import { existsSync, mkdirSync, readdirSync, rmSync, writeFileSync } from 'node:fs'
import { dirname, join, relative, resolve } from 'node:path'
import { pathToFileURL } from 'node:url'

const MODULE_EXTENSION = /\.(ts|tsx)$/
const DECLARATION_FILE = /\.d\.ts$/
const CONTRACT_SUFFIX = '.contract.ts'

export function overrideRoots(repoRoot) {
  return {
    overridesSource: join(repoRoot, 'overrides', 'renderer', 'src'),
    upstreamSource: join(repoRoot, 'src', 'renderer', 'src'),
    contracts: join(repoRoot, 'overrides', 'contracts')
  }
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

export function findTwinModules(repoRoot) {
  const roots = overrideRoots(repoRoot)
  return listFiles(roots.overridesSource)
    .filter((file) => MODULE_EXTENSION.test(file) && !DECLARATION_FILE.test(file))
    .map((file) => toPosix(relative(roots.overridesSource, file)))
    .filter((modulePath) => existsSync(join(roots.upstreamSource, modulePath)))
    .sort()
}

function contractSource(modulePath) {
  const specifier = modulePath.replace(MODULE_EXTENSION, '')
  return [
    `import type * as Override from '@/${specifier}'`,
    `import type * as Upstream from '@upstream/${specifier}'`,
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
  const roots = overrideRoots(repoRoot)
  const twins = findTwinModules(repoRoot)
  const expected = new Set(
    twins.map((modulePath) => modulePath.replace(MODULE_EXTENSION, CONTRACT_SUFFIX))
  )
  for (const file of listFiles(roots.contracts)) {
    if (!expected.has(toPosix(relative(roots.contracts, file)))) {
      rmSync(file)
    }
  }
  for (const modulePath of twins) {
    const target = join(roots.contracts, modulePath.replace(MODULE_EXTENSION, CONTRACT_SUFFIX))
    mkdirSync(dirname(target), { recursive: true })
    writeFileSync(target, contractSource(modulePath))
  }
  return twins
}

if (import.meta.url === pathToFileURL(process.argv[1]).href) {
  const repoRoot = resolve(import.meta.dirname, '..', '..')
  const twins = generateOverrideContracts(repoRoot)
  console.log(`override contracts: ${twins.length}`)
}
