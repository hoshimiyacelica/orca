import { spawnSync } from 'node:child_process'
import { readFileSync } from 'node:fs'
import { createRequire } from 'node:module'
import { dirname, join, relative, resolve } from 'node:path'
import { findStaleCssHooks } from './find-stale-css-hooks.mjs'
import {
  generateOverrideContracts,
  listFiles,
  overrideScopes
} from './generate-override-contracts.mjs'

const RELATIVE_IMPORT = /(?:\bfrom\s*|\bimport\s*\(?\s*)['"](\.{1,2}\/[^'"]*)['"]/g
const SOURCE_FILE = /\.(ts|tsx|mts|js|jsx|mjs)$/
const TYPECHECK_PROJECTS = [
  { project: 'overrides/tsconfig.node.json', requiredSource: null },
  { project: 'overrides/tsconfig.web.json', requiredSource: null },
  { project: 'overrides/tsconfig.preload.json', requiredSource: 'overrides/preload' }
]
const TSC_HEAP_MB = 8192

export function findRelativeImports(repoRoot) {
  return overrideScopes(repoRoot).flatMap((scope) =>
    listFiles(scope.overridesSource)
      .filter((file) => SOURCE_FILE.test(file))
      .flatMap((file) =>
        [...readFileSync(file, 'utf8').matchAll(RELATIVE_IMPORT)].map((match) => ({
          file: relative(repoRoot, file),
          specifier: match[1],
          hint: `${scope.alias}/ or ${scope.upstreamAlias}/`
        }))
      )
  )
}

function typescriptCompiler(repoRoot) {
  const require = createRequire(join(repoRoot, 'package.json'))
  const manifestPath = require.resolve('typescript/package.json')
  const { bin } = JSON.parse(readFileSync(manifestPath, 'utf8'))
  return join(dirname(manifestPath), typeof bin === 'string' ? bin : bin.tsc)
}

function hasInputs(repoRoot, requiredSource) {
  return requiredSource === null || listFiles(join(repoRoot, requiredSource)).length > 0
}

export function typecheckOverrides(repoRoot) {
  const compiler = typescriptCompiler(repoRoot)
  return TYPECHECK_PROJECTS.filter(({ project, requiredSource }) => {
    if (!hasInputs(repoRoot, requiredSource)) {
      console.log(`typecheck skipped: ${project} (no files in ${requiredSource})`)
      return false
    }
    const result = spawnSync(
      process.execPath,
      [`--max-old-space-size=${TSC_HEAP_MB}`, compiler, '--noEmit', '-p', project],
      { cwd: repoRoot, stdio: 'inherit' }
    )
    return result.status !== 0
  }).map(({ project }) => project)
}

export function runOverrideChecks(repoRoot) {
  const twins = generateOverrideContracts(repoRoot)
  console.log(`override contracts: ${twins.length}`)
  const relativeImports = findRelativeImports(repoRoot)
  for (const { file, specifier, hint } of relativeImports) {
    console.error(`relative import "${specifier}" in ${file}: use ${hint}`)
  }
  const staleHooks = findStaleCssHooks(repoRoot)
  for (const { file, selector } of staleHooks) {
    console.error(
      `${selector} in ${file} matches nothing rendered by upstream or override components`
    )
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
