import { spawnSync } from 'node:child_process'
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join, resolve } from 'node:path'
import { parseArgs } from 'node:util'
import { runOverrideChecks } from './check-overrides.mjs'
import { overrideScopes } from './generate-override-contracts.mjs'

const COMMIT_SHA = /^[0-9a-f]{40}$/
const UPSTREAM_BRANCH = 'refs/heads/main'
const UPSTREAM_REPOSITORY = 'stablyai/orca'
const FORK_REMOTE = 'origin'
const BASE_FILE = 'overrides/upstream-base.txt'
const UPSTREAM_BUILD_DEPENDENCIES = [
  'electron.vite.config.ts',
  'config/build-plugins/main-chunk-groups.ts'
]
const UPSTREAM_TWIN_DEPENDENCIES = {
  'overrides/main/ai-vault/parse-cache/session-parse-cache-store.ts': [
    'src/main/ai-vault/parse-cache/session-parse-cache-database.ts',
    'src/main/ai-vault/parse-cache/session-parse-cache-persistence.ts',
    'src/main/ai-vault/parse-cache/session-parse-cache-row.ts',
    'src/main/ai-vault/parse-cache/session-scanner-parse-cache.ts',
    'src/main/ai-vault/parse-cache/session-sidecar-stat.ts',
    'src/main/ai-vault/parsing/session-scanner-candidate-parse.ts',
    'src/main/ai-vault/scan-service/session-scanner-service-entry.ts',
    'src/main/ai-vault/scanners/session-scanner-graph-parsers.ts',
    'src/main/ai-vault/session-scanner-types.ts',
    'src/main/ai-vault/transcripts/session-transcript-channel.ts',
    'src/main/ai-vault/transcripts/session-transcript-record-budget.ts',
    'src/shared/ai-vault/contracts/ai-vault-types.ts'
  ]
}
const ROOT_FILES_OUTSIDE_OVERRIDES = ['electron.vite.config.js']
const GITHUB_REMOTE_URL = /github\.com[:/]([^/]+\/[^/]+?)(?:\.git)?\/?$/
const EXIT_FAILURE = 1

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
      base: { type: 'string', default: 'main' },
      'skip-install': { type: 'boolean', default: false },
      'no-pr': { type: 'boolean', default: false },
      build: { type: 'boolean', default: false }
    }
  })
  return {
    repoRoot: cwd,
    commit: values.commit ?? null,
    remote: values.remote,
    base: values.base,
    skipInstall: values['skip-install'],
    openPr: !values['no-pr'],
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

function mergeTitle(latestBase) {
  return `chore(overrides): merge upstream main ${shortSha(latestBase)}`
}

function assertCleanWorktree(repoRoot) {
  const status = git(repoRoot, ['status', '--porcelain']).stdout
  if (status !== '') {
    throw new SyncError(`working tree is not clean:\n${status}`)
  }
}

function readUpstreamMainCommit(repoRoot, remote) {
  const line = git(repoRoot, ['ls-remote', remote, UPSTREAM_BRANCH]).stdout
  return assertCommitSha(line.split('\t')[0])
}

function fetchForkHead(repoRoot, base) {
  git(repoRoot, ['fetch', '--no-tags', FORK_REMOTE, base])
  return assertCommitSha(git(repoRoot, ['rev-parse', 'FETCH_HEAD']).stdout)
}

function readBaseAt(repoRoot, forkHead) {
  return assertCommitSha(git(repoRoot, ['show', `${forkHead}:${BASE_FILE}`]).stdout)
}

function fetchUpstreamCommit(repoRoot, remote, sha) {
  git(repoRoot, ['fetch', '--no-tags', remote, sha])
}

export function findOverrideDrift(repoRoot, forkHead, currentBase, latestBase) {
  const sourceDirs = overrideScopes(repoRoot).map(({ sourceDir }) => sourceDir)
  const overriddenPaths = git(repoRoot, [
    'ls-tree',
    '-r',
    '--name-only',
    '-z',
    forkHead,
    '--',
    ...sourceDirs.map((sourceDir) => `overrides/${sourceDir}`)
  ])
    .stdout.split('\0')
    .filter(Boolean)
  const twinDependencies = overriddenPaths.flatMap((path) => UPSTREAM_TWIN_DEPENDENCIES[path] ?? [])
  const upstreamPaths = new Set([...UPSTREAM_BUILD_DEPENDENCIES, ...twinDependencies])
  for (const path of overriddenPaths) {
    upstreamPaths.add(path.replace(/^overrides\//, 'src/'))
  }
  const changed = git(repoRoot, [
    'diff',
    '--name-status',
    '--no-renames',
    currentBase,
    latestBase,
    '--',
    ...sourceDirs.map((sourceDir) => `src/${sourceDir}`),
    ...UPSTREAM_BUILD_DEPENDENCIES,
    ...twinDependencies
  ]).stdout
  return changed
    .split('\n')
    .filter(Boolean)
    .map((line) => {
      const [status, path] = line.split('\t')
      return { status, upstreamPath: path }
    })
    .filter(({ upstreamPath }) => upstreamPaths.has(upstreamPath))
}

function readStartingPoint(repoRoot) {
  const branch = git(repoRoot, ['branch', '--show-current']).stdout
  return branch === ''
    ? { switchArgs: ['--detach', git(repoRoot, ['rev-parse', 'HEAD']).stdout] }
    : { switchArgs: [branch] }
}

function assertBranchIsFree(repoRoot, syncBranch) {
  const local = git(repoRoot, ['rev-parse', '--verify', '--quiet', `refs/heads/${syncBranch}`], {
    allowFailure: true
  })
  if (local.ok) {
    throw new SyncError(`branch ${syncBranch} already exists locally; delete it or merge its PR`)
  }
  const remote = git(repoRoot, ['ls-remote', '--heads', FORK_REMOTE, syncBranch]).stdout
  if (remote !== '') {
    throw new SyncError(
      `branch ${syncBranch} already exists on ${FORK_REMOTE}; merge or close its PR`
    )
  }
}

function abandonSyncBranch(repoRoot, syncBranch, startingPoint) {
  git(repoRoot, ['merge', '--abort'], { allowFailure: true })
  git(repoRoot, ['reset', '--hard'], { allowFailure: true })
  git(repoRoot, ['switch', ...startingPoint.switchArgs], { allowFailure: true })
  git(repoRoot, ['branch', '-D', syncBranch], { allowFailure: true })
}

function assertUpstreamTouchAllowlist(repoRoot, latestBase) {
  const touched = git(repoRoot, ['diff', '--cached', '--name-only', latestBase])
    .stdout.split('\n')
    .filter(Boolean)
  const outside = touched.filter(
    (path) => !path.startsWith('overrides/') && !ROOT_FILES_OUTSIDE_OVERRIDES.includes(path)
  )
  if (outside.length > 0) {
    throw new SyncError(`merge result touches upstream files:\n${outside.join('\n')}`)
  }
}

function startMerge(repoRoot, syncBranch, forkHead, latestBase, startingPoint) {
  git(repoRoot, ['switch', '-c', syncBranch, forkHead])
  const merge = git(repoRoot, ['merge', '--no-ff', '--no-commit', latestBase], {
    allowFailure: true
  })
  if (!merge.ok) {
    abandonSyncBranch(repoRoot, syncBranch, startingPoint)
    throw new SyncError(
      `merging ${shortSha(latestBase)} into ${shortSha(forkHead)} conflicted; nothing was changed`
    )
  }
  try {
    assertUpstreamTouchAllowlist(repoRoot, latestBase)
  } catch (error) {
    abandonSyncBranch(repoRoot, syncBranch, startingPoint)
    throw error
  }
}

function commitMerge(repoRoot, latestBase) {
  writeFileSync(join(repoRoot, BASE_FILE), `${latestBase}\n`)
  git(repoRoot, ['add', BASE_FILE])
  git(repoRoot, ['commit', '-m', mergeTitle(latestBase)])
}

function readForkRepository(repoRoot) {
  const url = git(repoRoot, ['remote', 'get-url', FORK_REMOTE]).stdout
  const match = GITHUB_REMOTE_URL.exec(url)
  if (!match) {
    throw new SyncError(`cannot read owner/repo from ${FORK_REMOTE} URL: ${url}`)
  }
  return match[1]
}

function buildPullRequestBody(currentBase, latestBase, drifts) {
  const driftSection =
    drifts.length === 0
      ? '差し替え元やビルドが依存する上流ファイルに変更はない。'
      : [
          '差し替え元やビルドが依存する上流ファイルが変わった。上流の変更を読み、必要なら fork に取り込む。',
          '',
          ...drifts.map(({ status, upstreamPath }) => `- [ ] \`${status}\` \`${upstreamPath}\``)
        ].join('\n')
  return [
    '## 上流の取り込み',
    '',
    `- 旧基準コミット: \`${currentBase}\``,
    `- 新基準コミット: \`${latestBase}\``,
    `- 比較: https://github.com/${UPSTREAM_REPOSITORY}/compare/${currentBase}...${latestBase}`,
    '',
    '## 差し替え元とビルド依存の変更',
    '',
    driftSection,
    '',
    '## マージ方法',
    '',
    'このPRは「Create a merge commit」でマージする。squash や rebase でマージすると上流の履歴とつながらなくなり、次の取り込みで競合する。',
    '',
    '## Performance',
    '',
    '実行時の挙動は変わらない。',
    ''
  ].join('\n')
}

function openPullRequest(repoRoot, syncBranch, base, currentBase, latestBase, drifts) {
  const repository = readForkRepository(repoRoot)
  git(repoRoot, ['push', '-u', FORK_REMOTE, syncBranch])
  const bodyDirectory = mkdtempSync(join(tmpdir(), 'sync-upstream-'))
  try {
    const bodyFile = join(bodyDirectory, 'body.md')
    writeFileSync(bodyFile, buildPullRequestBody(currentBase, latestBase, drifts))
    return run(repoRoot, 'gh', [
      'pr',
      'create',
      '--repo',
      repository,
      '--base',
      base,
      '--head',
      syncBranch,
      '--title',
      mergeTitle(latestBase),
      '--body-file',
      bodyFile
    ]).stdout
  } finally {
    rmSync(bodyDirectory, { recursive: true, force: true })
  }
}

export function runSync(options) {
  const { repoRoot } = options
  assertCleanWorktree(repoRoot)
  const latestBase = options.commit
    ? assertCommitSha(options.commit)
    : readUpstreamMainCommit(repoRoot, options.remote)
  const forkHead = fetchForkHead(repoRoot, options.base)
  const currentBase = readBaseAt(repoRoot, forkHead)
  if (currentBase === latestBase) {
    return { status: 'up-to-date', currentBase }
  }
  fetchUpstreamCommit(repoRoot, options.remote, latestBase)
  const drifts = findOverrideDrift(repoRoot, forkHead, currentBase, latestBase)
  const syncBranch = `sync/${shortSha(latestBase)}`
  assertBranchIsFree(repoRoot, syncBranch)
  startMerge(repoRoot, syncBranch, forkHead, latestBase, readStartingPoint(repoRoot))
  commitMerge(repoRoot, latestBase)
  if (!options.skipInstall) {
    runInherited(repoRoot, 'pnpm', ['install', '--frozen-lockfile'])
  }
  if (!runOverrideChecks(repoRoot)) {
    return { status: 'checks-failed', branch: syncBranch, latestBase, drifts }
  }
  const result = options.openPr
    ? {
        status: 'pr-opened',
        branch: syncBranch,
        latestBase,
        drifts,
        prUrl: openPullRequest(repoRoot, syncBranch, options.base, currentBase, latestBase, drifts)
      }
    : { status: 'branch-ready', branch: syncBranch, latestBase, drifts }
  if (options.build) {
    runInherited(repoRoot, 'pnpm', ['run', 'build:win'])
  }
  return result
}

function printDrifts(drifts) {
  for (const { status, upstreamPath } of drifts) {
    console.log(`  ${status}\t${upstreamPath}`)
  }
}

function report(result) {
  if (result.status === 'up-to-date') {
    console.log(`up to date with upstream main ${shortSha(result.currentBase)}`)
    return 0
  }
  if (result.status === 'checks-failed') {
    console.error(
      `override checks failed on ${result.branch} (merged upstream ${shortSha(result.latestBase)}).\n` +
        'fix the overrides on that branch, push it, and open the PR; merge it with "Create a merge commit".'
    )
    printDrifts(result.drifts)
    return EXIT_FAILURE
  }
  if (result.drifts.length > 0) {
    console.log('upstream changed override sources or build dependencies:')
    printDrifts(result.drifts)
  }
  if (result.status === 'branch-ready') {
    console.log(`branch ${result.branch} is ready with upstream ${shortSha(result.latestBase)}`)
    return 0
  }
  console.log(`opened ${result.prUrl} for ${result.branch}; merge it with "Create a merge commit"`)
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
