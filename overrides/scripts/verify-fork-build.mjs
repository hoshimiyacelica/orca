import { existsSync, readFileSync } from 'node:fs'
import { dirname, isAbsolute, join, relative, resolve } from 'node:path'
import { listFiles } from './generate-override-contracts.mjs'

const SCRIPT_SOURCE = /\.(ts|tsx|mts|cts|js|jsx|mjs|cjs)$/
const DECLARATION_FILE = /\.d\.(ts|mts|cts)$/

function isInside(root, file) {
  const rel = relative(root, file)
  return rel !== '' && !rel.startsWith('..') && !isAbsolute(rel)
}

function manifestModulePaths(manifest) {
  return Object.entries(manifest).flatMap(([key, chunk]) => [key, chunk.src].filter(Boolean))
}

export function findForkRendererModules(repoRoot) {
  const manifestPath = join(repoRoot, 'out', 'renderer', '.vite', 'manifest.json')
  if (!existsSync(manifestPath)) {
    throw new Error(`${relative(repoRoot, manifestPath)} is missing; run pnpm build:electron-vite`)
  }
  const rendererRoot = join(repoRoot, 'src', 'renderer')
  const overridesSource = join(repoRoot, 'overrides', 'renderer', 'src')
  const manifest = JSON.parse(readFileSync(manifestPath, 'utf8'))
  return [...new Set(manifestModulePaths(manifest))].filter((modulePath) =>
    isInside(overridesSource, resolve(rendererRoot, modulePath))
  )
}

function findMissingMainOverrideSources(repoRoot) {
  const missing = new Set(
    ['main', 'shared']
      .flatMap((scope) => listFiles(join(repoRoot, 'overrides', scope)))
      .filter((file) => SCRIPT_SOURCE.test(file) && !DECLARATION_FILE.test(file))
      .map((file) => relative(repoRoot, file))
  )
  if (missing.size === 0) {
    return []
  }

  for (const mapPath of listFiles(join(repoRoot, 'out', 'main'))) {
    if (!mapPath.endsWith('.map')) {
      continue
    }
    const { sourceRoot, sources } = JSON.parse(readFileSync(mapPath, 'utf8'))
    const sourceDir = resolve(dirname(mapPath), (sourceRoot ?? '').replaceAll('\\', '/'))
    for (const source of sources) {
      if (source) {
        missing.delete(relative(repoRoot, resolve(sourceDir, source.replaceAll('\\', '/'))))
      }
    }
    if (missing.size === 0) {
      return []
    }
  }

  return [...missing].map((file) => file.replaceAll('\\', '/')).sort()
}

if (import.meta.main) {
  const repoRoot = resolve(import.meta.dirname, '..', '..')
  const forkModules = findForkRendererModules(repoRoot)
  if (forkModules.length === 0) {
    console.error(
      'out/renderer was not built through electron.vite.config.js: its manifest names no overrides/renderer/src module. Rebuild with pnpm build:electron-vite (no --config, not the :parallel scripts).'
    )
    process.exit(1)
  }
  const missingMainSources = findMissingMainOverrideSources(repoRoot)
  if (missingMainSources.length > 0) {
    console.error(
      'out/main sourcemaps are missing these overrides. Rebuild with pnpm build:electron-vite (no --config).'
    )
    for (const file of missingMainSources) {
      console.error(`  ${file}`)
    }
    process.exit(1)
  }
  console.log(
    `fork build verified: out/renderer manifest names ${forkModules.length} overrides module(s)`
  )
  for (const modulePath of forkModules) {
    console.log(`  ${modulePath}`)
  }
}
