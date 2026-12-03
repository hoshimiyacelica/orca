import { spawnSync } from 'node:child_process'
import { readFileSync, writeFileSync } from 'node:fs'
import { join, relative, resolve } from 'node:path'
import { parseArgs } from 'node:util'
import { listFiles, overrideRoots } from './generate-override-contracts.mjs'
import { runOverrideChecks } from './check-overrides.mjs'

const COMMIT_SHA = /^[0-9a-f]{40}$/
const UPSTREAM_BRANCH = 'refs/heads/main'
const BASE_FILE = 'overrides/upstream-base.txt'
const ROOT_FILES_OUTSIDE_OVERRIDES = ['electron.vite.config.js']
const EXIT_FAILURE = 1
const EXIT_DRIFT = 2

class SyncError extends Error {
  constructor(message, exitCode = EXIT_FAILURE) {
    super(message)
    this.exitCode = exitCode
  }
}

function run(repoRoot, command, args, { allowFailure = false, shell = false } = {}) {
  const result = spawnSync(command, args, { cwd: repoRoot, encoding: 'utf8', shell })
  if (result.status !== 0 && !allowFailure) {
    throw new SyncError(`${command} ${args.join(' ')} failed:\n${result.stderr || result.stdout}`)
  }
  return { ok: result.status === 0, stdout: result.stdout.trim() }
}

function git(repoRoot, args, options) {
  return run(repoRoot, 'git', args, options)
}

function runInherited(repoRoot, command, args) {
  const result = spawnSync(command, args, { cwd: repoRoot, stdio: 'inherit', shell: true })
  if (result.status !== 0) {
    throw new SyncError(`${command} ${args.join(' ')} failed`)
  }
}

export function parseSyncArgs(argv, cwd) {
  const { values } = parseArgs({
    args: argv,
    options: {
      commit: { type: 'string' },
      remote: { type: 'string', default: 'upstream' },
      'accept-drift': { type: 'boolean', default: false },
      'skip-install': { type: 'boolean', default: false },
      build: { type: 'boolean', default: false }
    }
  })
  return {
    repoRoot: cwd,
    commit: values.commit ?? null,
    remote: values.remote,
    acceptDrift: values['accept-drift'],
    skipInstall: values['skip-install'],
    build: values.build
  }
}

function assertCommitSha(sha) {
  if (!COMMIT_SHA.test(sha)) {
    throw new SyncError(`not a full commit SHA: ${sha}`)
  }
  return sha
}

function shortSha(sha) {
  return sha.slice(0, 10)
}

export function readUpstreamMainCommit(repoRoot, remote) {
  const line = git(repoRoot, ['ls-remote', remote, UPSTREAM_BRANCH]).stdout
  return assertCommitSha(line.split('\t')[0])
}

export function readCurrentBase(repoRoot) {
  return assertCommitSha(readFileSync(join(repoRoot, BASE_FILE), 'utf8').trim())
}

export function assertCleanWorktree(repoRoot) {
  const status = git(repoRoot, ['status', '--porcelain']).stdout
  if (status !== '') {
    throw new SyncError(`working tree is not clean:\n${status}`)
  }
  const branch = git(repoRoot, ['branch', '--show-current']).stdout
  if (branch !== 'main') {
    throw new SyncError(`run on main, not ${branch || 'a detached HEAD'}`)
  }
}

export function fetchCommit(repoRoot, remote, sha) {
  git(repoRoot, ['fetch', '--depth=1', '--no-tags', remote, sha])
}

export function findOverrideDrift(repoRoot, currentBase, latestBase) {
  const { overridesSource } = overrideRoots(repoRoot)
  const upstreamPaths = listFiles(overridesSource).map(
    (file) => `src/renderer/src/${relative(overridesSource, file).split('\\').join('/')}`
  )
  if (upstreamPaths.length === 0) {
    return []
  }
  const changed = git(repoRoot, [
    'diff',
    '--name-status',
    '--no-renames',
    currentBase,
    latestBase,
    '--',
    ...upstreamPaths
  ]).stdout
  return changed
    .split('\n')
    .filter(Boolean)
    .map((line) => {
      const [status, path] = line.split('\t')
      return { status, upstreamPath: path }
    })
}

function rebaseOnto(repoRoot, syncBranch, currentBase, latestBase) {
  git(repoRoot, ['switch', '-c', syncBranch])
  const rebase = git(repoRoot, ['rebase', '--onto', latestBase, currentBase, syncBranch], {
    allowFailure: true
  })
  if (!rebase.ok) {
    git(repoRoot, ['rebase', '--abort'], { allowFailure: true })
    git(repoRoot, ['switch', 'main'])
    git(repoRoot, ['branch', '-D', syncBranch])
    throw new SyncError(`rebase onto ${shortSha(latestBase)} conflicted; main is unchanged`)
  }
}

export function assertUpstreamTouchAllowlist(repoRoot, latestBase) {
  const touched = git(repoRoot, ['diff', '--name-only', latestBase, 'HEAD'])
    .stdout.split('\n')
    .filter(Boolean)
  const outside = touched.filter(
    (path) => !path.startsWith('overrides/') && !ROOT_FILES_OUTSIDE_OVERRIDES.includes(path)
  )
  if (outside.length > 0) {
    throw new SyncError(`personal commits touch upstream files:\n${outside.join('\n')}`)
  }
}

function abandonSyncBranch(repoRoot, syncBranch) {
  git(repoRoot, ['reset', '--hard'], { allowFailure: true })
  git(repoRoot, ['switch', 'main'], { allowFailure: true })
  git(repoRoot, ['branch', '-D', syncBranch], { allowFailure: true })
}

function commitBase(repoRoot, latestBase) {
  writeFileSync(join(repoRoot, BASE_FILE), `${latestBase}\n`)
  git(repoRoot, ['add', BASE_FILE])
  git(repoRoot, ['commit', '-m', `chore(overrides): sync to upstream main ${shortSha(latestBase)}`])
}

function moveMainToSyncBranch(repoRoot, syncBranch, currentBase) {
  const backupBranch = `backup/main-${shortSha(currentBase)}`
  git(repoRoot, ['branch', '-f', backupBranch, 'main'])
  git(repoRoot, ['branch', '-f', 'main', syncBranch])
  git(repoRoot, ['switch', 'main'])
  git(repoRoot, ['branch', '-D', syncBranch])
  return backupBranch
}

export function runSync(options) {
  const { repoRoot } = options
  assertCleanWorktree(repoRoot)
  const currentBase = readCurrentBase(repoRoot)
  const latestBase = options.commit
    ? assertCommitSha(options.commit)
    : readUpstreamMainCommit(repoRoot, options.remote)
  if (currentBase === latestBase) {
    return { status: 'up-to-date', currentBase }
  }
  fetchCommit(repoRoot, options.remote, latestBase)
  const drifts = findOverrideDrift(repoRoot, currentBase, latestBase)
  if (drifts.length > 0 && !options.acceptDrift) {
    return { status: 'drift-detected', currentBase, latestBase, drifts }
  }
  const syncBranch = `sync/${shortSha(latestBase)}`
  rebaseOnto(repoRoot, syncBranch, currentBase, latestBase)
  try {
    assertUpstreamTouchAllowlist(repoRoot, latestBase)
    commitBase(repoRoot, latestBase)
    if (!options.skipInstall) {
      runInherited(repoRoot, 'pnpm', ['install', '--frozen-lockfile'])
    }
    if (!runOverrideChecks(repoRoot)) {
      throw new SyncError('override checks failed')
    }
  } catch (error) {
    abandonSyncBranch(repoRoot, syncBranch)
    throw error
  }
  const backupBranch = moveMainToSyncBranch(repoRoot, syncBranch, currentBase)
  if (options.build) {
    runInherited(repoRoot, 'pnpm', ['run', 'build:win'])
  }
  return { status: 'synced', currentBase, latestBase, backupBranch, drifts, built: options.build }
}

function report(result) {
  if (result.status === 'up-to-date') {
    console.log(`up to date with upstream main ${shortSha(result.currentBase)}`)
    return 0
  }
  if (result.status === 'drift-detected') {
    console.error(
      `upstream changed overridden files between ${shortSha(result.currentBase)} and ${shortSha(result.latestBase)}:`
    )
    for (const { status, upstreamPath } of result.drifts) {
      console.error(`  ${status}\t${upstreamPath}`)
    }
    console.error('update the overrides, commit them, and rerun with --accept-drift')
    return EXIT_DRIFT
  }
  console.log(
    `synced ${shortSha(result.currentBase)} -> ${shortSha(result.latestBase)}; previous main kept as ${result.backupBranch}`
  )
  return 0
}

if (import.meta.main) {
  const repoRoot = resolve(import.meta.dirname, '..', '..')
  try {
    process.exit(report(runSync(parseSyncArgs(process.argv.slice(2), repoRoot))))
  } catch (error) {
    console.error(error instanceof SyncError ? error.message : error)
    process.exit(error instanceof SyncError ? error.exitCode : EXIT_FAILURE)
  }
}
