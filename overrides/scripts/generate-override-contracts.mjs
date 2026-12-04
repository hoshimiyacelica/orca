import { existsSync, mkdirSync, readdirSync, rmSync, writeFileSync } from 'node:fs'
import { dirname, join, relative, resolve } from 'node:path'

const MODULE_EXTENSION = /\.(ts|tsx)$/
const DECLARATION_FILE = /\.d\.ts$/
const CONTRACT_SUFFIX = '.contract.ts'

const SCOPES = [
  { name: 'renderer', sourceDir: 'renderer/src', alias: '@', upstreamAlias: '@upstream' },
  { name: 'main', sourceDir: 'main', alias: '@main', upstreamAlias: '@upstream-main' },
  { name: 'preload', sourceDir: 'preload', alias: '@preload', upstreamAlias: '@upstream-preload' },
  { name: 'shared', sourceDir: 'shared', alias: '@shared', upstreamAlias: '@upstream-shared' }
]

function contractsRoot(repoRoot) {
  return join(repoRoot, 'overrides', 'contracts')
}

export function overrideScopes(repoRoot) {
  return SCOPES.map((scope) => ({
    ...scope,
    overridesSource: join(repoRoot, 'overrides', scope.sourceDir),
    upstreamSource: join(repoRoot, 'src', scope.sourceDir)
  }))
}

export function overrideRoots(repoRoot) {
  return overrideScopes(repoRoot).find((scope) => scope.name === 'renderer')
}

export function listFiles(root) {
  if (!existsSync(root)) {
    return []
  }
  return readdirSync(root, { withFileTypes: true, recursive: true })
    .filter((entry) => entry.isFile())
    .map((entry) => join(entry.parentPath, entry.name))
}

function toPosix(path) {
  return path.split('\\').join('/')
}

function findScopeTwins(scope) {
  return listFiles(scope.overridesSource)
    .filter((file) => MODULE_EXTENSION.test(file) && !DECLARATION_FILE.test(file))
    .map((file) => toPosix(relative(scope.overridesSource, file)))
    .filter((modulePath) => existsSync(join(scope.upstreamSource, modulePath)))
    .sort()
    .map((modulePath) => ({ scope, modulePath }))
}

export function findTwinModules(repoRoot) {
  return overrideScopes(repoRoot).flatMap(findScopeTwins)
}

function contractPath({ scope, modulePath }) {
  return `${scope.name}/${modulePath.replace(MODULE_EXTENSION, CONTRACT_SUFFIX)}`
}

function contractSource({ scope, modulePath }) {
  const specifier = modulePath.replace(MODULE_EXTENSION, '')
  return [
    `import type * as Override from '${scope.alias}/${specifier}'`,
    `import type * as Upstream from '${scope.upstreamAlias}/${specifier}'`,
    '',
    'type Widen<T> = T extends string',
    '  ? string',
    '  : T extends number',
    '    ? number',
    '    : T extends boolean',
    '      ? boolean',
    '      : T extends (...args: never[]) => unknown',
    '        ? T',
    '        : T extends object',
    '          ? { [K in keyof T]: Widen<T[K]> }',
    '          : T',
    '',
    'type Covers<Wide extends Narrow, Narrow> = Wide',
    '',
    'export type ExportContract = Covers<typeof Override, Widen<typeof Upstream>>',
    ''
  ].join('\n')
}

export function generateOverrideContracts(repoRoot) {
  const contracts = contractsRoot(repoRoot)
  const twins = findTwinModules(repoRoot)
  const expected = new Set(twins.map(contractPath))
  for (const file of listFiles(contracts)) {
    if (!expected.has(toPosix(relative(contracts, file)))) {
      rmSync(file)
    }
  }
  for (const twin of twins) {
    const target = join(contracts, contractPath(twin))
    mkdirSync(dirname(target), { recursive: true })
    writeFileSync(target, contractSource(twin))
  }
  return twins
}

if (import.meta.main) {
  const repoRoot = resolve(import.meta.dirname, '..', '..')
  const twins = generateOverrideContracts(repoRoot)
  console.log(`override contracts: ${twins.length}`)
}
