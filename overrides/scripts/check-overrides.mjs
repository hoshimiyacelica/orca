import { spawnSync } from 'node:child_process'
import { readFileSync } from 'node:fs'
import { createRequire } from 'node:module'
import { dirname, join, relative, resolve } from 'node:path'
import { findStaleCssHooks } from './find-stale-css-hooks.mjs'
import {
  generateOverrideContracts,
  listFiles,
  overrideRoots
} from './generate-override-contracts.mjs'

const RELATIVE_IMPORT = /(?:\bfrom\s*|\bimport\s*\(?\s*)['"](\.{1,2}\/[^'"]*)['"]/g
const SOURCE_FILE = /\.(ts|tsx|mts|js|jsx|mjs)$/
const TYPECHECK_PROJECTS = ['overrides/tsconfig.node.json', 'overrides/tsconfig.web.json']
const TSC_HEAP_MB = 8192

export function findRelativeImports(repoRoot) {
  const { overridesSource } = overrideRoots(repoRoot)
  return listFiles(overridesSource)
    .filter((file) => SOURCE_FILE.test(file))
    .flatMap((file) =>
      [...readFileSync(file, 'utf8').matchAll(RELATIVE_IMPORT)].map((match) => ({
        file: relative(repoRoot, file),
        specifier: match[1]
      }))
    )
}

function typescriptCompiler(repoRoot) {
  const require = createRequire(join(repoRoot, 'package.json'))
  const manifestPath = require.resolve('typescript/package.json')
  const { bin } = JSON.parse(readFileSync(manifestPath, 'utf8'))
  return join(dirname(manifestPath), typeof bin === 'string' ? bin : bin.tsc)
}

export function typecheckOverrides(repoRoot) {
  const compiler = typescriptCompiler(repoRoot)
  return TYPECHECK_PROJECTS.filter((project) => {
    const result = spawnSync(
      process.execPath,
      [`--max-old-space-size=${TSC_HEAP_MB}`, compiler, '--noEmit', '-p', project],
      { cwd: repoRoot, stdio: 'inherit' }
    )
    return result.status !== 0
  })
}

export function runOverrideChecks(repoRoot) {
  const twins = generateOverrideContracts(repoRoot)
  console.log(`override contracts: ${twins.length}`)
  const relativeImports = findRelativeImports(repoRoot)
  for (const { file, specifier } of relativeImports) {
    console.error(`relative import "${specifier}" in ${file}: use @/ or @upstream/`)
  }
  const staleHooks = findStaleCssHooks(repoRoot)
  for (const { file, selector } of staleHooks) {
    console.error(`${selector} in ${file} no longer matches any upstream component`)
  }
  const failedProjects = typecheckOverrides(repoRoot)
  for (const project of failedProjects) {
    console.error(`typecheck failed: ${project}`)
  }
  return relativeImports.length === 0 && staleHooks.length === 0 && failedProjects.length === 0
}

if (import.meta.main) {
  const repoRoot = resolve(import.meta.dirname, '..', '..')
  process.exit(runOverrideChecks(repoRoot) ? 0 : 1)
}
