import { readFileSync } from 'node:fs'
import { join, relative } from 'node:path'
import { listFiles, overrideRoots } from './generate-override-contracts.mjs'

const CSS_HOOK = /\[data-(slot|variant|size)\s*=\s*["']?([\w-]+)["']?\s*\]/g
const RENDERED_SLOT = /data-slot=\{?["'`]([\w-]+)["'`]\}?/g
const VARIANT_NAME = /^\s*["']?([\w-]+)["']?\s*:|["']([\w-]+)["']/gm
const COMPONENT_SOURCE = /\.(ts|tsx)$/

function collect(files, pattern) {
  const values = new Set()
  for (const file of files) {
    for (const match of readFileSync(file, 'utf8').matchAll(pattern)) {
      values.add(match[1] ?? match[2])
    }
  }
  return values
}

function upstreamHookValues(upstreamSource) {
  const sources = listFiles(upstreamSource).filter((file) => COMPONENT_SOURCE.test(file))
  const uiSources = listFiles(join(upstreamSource, 'components', 'ui')).filter((file) =>
    COMPONENT_SOURCE.test(file)
  )
  const variantKeys = collect(uiSources, VARIANT_NAME)
  return { slot: collect(sources, RENDERED_SLOT), variant: variantKeys, size: variantKeys }
}

export function findStaleCssHooks(repoRoot) {
  const { overridesSource, upstreamSource } = overrideRoots(repoRoot)
  const stylesheets = listFiles(overridesSource).filter((file) => file.endsWith('.css'))
  if (stylesheets.length === 0) {
    return []
  }
  const known = upstreamHookValues(upstreamSource)
  return stylesheets.flatMap((file) =>
    [...readFileSync(file, 'utf8').matchAll(CSS_HOOK)]
      .filter(([, attribute, value]) => !known[attribute].has(value))
      .map(([selector]) => ({ file: relative(repoRoot, file), selector }))
  )
}
