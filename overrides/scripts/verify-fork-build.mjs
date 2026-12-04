import { existsSync, readFileSync } from 'node:fs'
import { isAbsolute, join, relative, resolve } from 'node:path'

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

if (import.meta.main) {
  const repoRoot = resolve(import.meta.dirname, '..', '..')
  const forkModules = findForkRendererModules(repoRoot)
  if (forkModules.length === 0) {
    console.error(
      'out/renderer was not built through electron.vite.config.js: its manifest names no overrides/renderer/src module. Rebuild with pnpm build:electron-vite (no --config, not the :parallel scripts).'
    )
    process.exit(1)
  }
  console.log(
    `fork build verified: out/renderer manifest names ${forkModules.length} overrides module(s)`
  )
  for (const modulePath of forkModules) {
    console.log(`  ${modulePath}`)
  }
}
