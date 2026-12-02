import { spawnSync } from 'node:child_process'
import { readFileSync, writeFileSync } from 'node:fs'
import { join, relative, resolve } from 'node:path'
import { pathToFileURL } from 'node:url'
import { parseArgs } from 'node:util'
import { listFiles, overrideRoots } from './generate-override-contracts.mjs'
import { runOverrideChecks } from './check-overrides.mjs'

const RELEASE_TAG = /^v\d+\.\d+\.\d+$/
const UPSTREAM_REPOSITORY = 'stablyai/orca'
const TAG_FILE = 'overrides/upstream-tag.txt'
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
      tag: { type: 'string' },
      remote: { type: 'string', default: 'upstream' },
      'accept-drift': { type: 'boolean', default: false },
      'skip-install': { type: 'boolean', default: false },
      build: { type: 'boolean', default: false }
    }
  })
  return {
    repoRoot: cwd,
    tag: values.tag ?? null,
    remote: values.remote,
    acceptDrift: values['accept-drift'],
    skipInstall: values['skip-install'],
    build: values.build
  }
}

function assertReleaseTag(tag) {
  if (!RELEASE_TAG.test(tag)) {
    throw new SyncError(`not a release tag: ${tag}`)
  }
  return tag
}

export function readLatestReleaseTag(repoRoot) {
  return assertReleaseTag(
    run(repoRoot, 'gh', [
      'api',
      `repos/${UPSTREAM_REPOSITORY}/releases/latest`,
      '--jq',
      '.tag_name'
    ]).stdout
  )
}

export function readCurrentTag(repoRoot) {
  return assertReleaseTag(readFileSync(join(repoRoot, TAG_FILE), 'utf8').trim())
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

export function fetchTag(repoRoot, remote, tag) {
  git(repoRoot, ['fetch', '--depth=1', remote, 'tag', tag, '--no-tags'])
}

export function findOverrideDrift(repoRoot, currentTag, latestTag) {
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
    currentTag,
    latestTag,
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

function rebaseOnto(repoRoot, syncBranch, currentTag, latestTag) {
  git(repoRoot, ['switch', '-c', syncBranch])
  const rebase = git(repoRoot, ['rebase', '--onto', latestTag, currentTag, syncBranch], {
    allowFailure: true
  })
  if (!rebase.ok) {
    git(repoRoot, ['rebase', '--abort'], { allowFailure: true })
    git(repoRoot, ['switch', 'main'])
    git(repoRoot, ['branch', '-D', syncBranch])
    throw new SyncError(`rebase onto ${latestTag} conflicted; main is unchanged`)
  }
}

export function assertUpstreamTouchAllowlist(repoRoot, latestTag) {
  const touched = git(repoRoot, ['diff', '--name-only', latestTag, 'HEAD'])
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

function commitTag(repoRoot, latestTag) {
  writeFileSync(join(repoRoot, TAG_FILE), `${latestTag}\n`)
  git(repoRoot, ['add', TAG_FILE])
  git(repoRoot, ['commit', '-m', `chore(overrides): sync to upstream ${latestTag}`])
}

function moveMainToSyncBranch(repoRoot, syncBranch, currentTag) {
  const backupBranch = `backup/main-${currentTag}`
  git(repoRoot, ['branch', '-f', backupBranch, 'main'])
  git(repoRoot, ['branch', '-f', 'main', syncBranch])
  git(repoRoot, ['switch', 'main'])
  git(repoRoot, ['branch', '-D', syncBranch])
  return backupBranch
}

export function runSync(options) {
  const { repoRoot } = options
  assertCleanWorktree(repoRoot)
  const currentTag = readCurrentTag(repoRoot)
  const latestTag = options.tag ? assertReleaseTag(options.tag) : readLatestReleaseTag(repoRoot)
  if (currentTag === latestTag) {
    return { status: 'up-to-date', currentTag }
  }
  fetchTag(repoRoot, options.remote, latestTag)
  const drifts = findOverrideDrift(repoRoot, currentTag, latestTag)
  if (drifts.length > 0 && !options.acceptDrift) {
    return { status: 'drift-detected', currentTag, latestTag, drifts }
  }
  const syncBranch = `sync/${latestTag}`
  rebaseOnto(repoRoot, syncBranch, currentTag, latestTag)
  try {
    assertUpstreamTouchAllowlist(repoRoot, latestTag)
    commitTag(repoRoot, latestTag)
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
  const backupBranch = moveMainToSyncBranch(repoRoot, syncBranch, currentTag)
  if (options.build) {
    runInherited(repoRoot, 'pnpm', ['run', 'build:win'])
  }
  return { status: 'synced', currentTag, latestTag, backupBranch, drifts, built: options.build }
}

function report(result) {
  if (result.status === 'up-to-date') {
    console.log(`up to date with ${result.currentTag}`)
    return 0
  }
  if (result.status === 'drift-detected') {
    console.error(
      `upstream changed overridden files between ${result.currentTag} and ${result.latestTag}:`
    )
    for (const { status, upstreamPath } of result.drifts) {
      console.error(`  ${status}\t${upstreamPath}`)
    }
    console.error('update the overrides, commit them, and rerun with --accept-drift')
    return EXIT_DRIFT
  }
  console.log(
    `synced ${result.currentTag} -> ${result.latestTag}; previous main kept as ${result.backupBranch}`
  )
  return 0
}

if (import.meta.url === pathToFileURL(process.argv[1]).href) {
  const repoRoot = resolve(import.meta.dirname, '..', '..')
  try {
    process.exit(report(runSync(parseSyncArgs(process.argv.slice(2), repoRoot))))
  } catch (error) {
    console.error(error instanceof SyncError ? error.message : error)
    process.exit(error instanceof SyncError ? error.exitCode : EXIT_FAILURE)
  }
}
