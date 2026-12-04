import { existsSync, statSync } from 'node:fs'
import { dirname, isAbsolute, join, relative, resolve } from 'node:path'
import { normalizePath, type AliasOptions, type Plugin } from 'vite'

export type OverrideRootPair = {
  upstreamRoot: string
  overridesRoot: string
  aliases: readonly string[]
  upstreamAlias: string
}

type SplitRequest = { path: string; query: string }

const PROBE_EXTENSIONS = ['', '.ts', '.tsx', '.mts', '.js', '.jsx', '.mjs', '.json'] as const
const INDEX_FILES = ['index.ts', 'index.tsx', 'index.js'] as const

function splitQuery(id: string): SplitRequest {
  const at = id.indexOf('?')
  return at === -1 ? { path: id, query: '' } : { path: id.slice(0, at), query: id.slice(at) }
}

function isInside(root: string, file: string): boolean {
  const rel = relative(root, file)
  return rel !== '' && !rel.startsWith('..') && !isAbsolute(rel)
}

function isFile(filePath: string): boolean {
  return existsSync(filePath) && statSync(filePath).isFile()
}

function probeModule(base: string): string | null {
  for (const extension of PROBE_EXTENSIONS) {
    if (isFile(base + extension)) {
      return base + extension
    }
  }
  for (const index of INDEX_FILES) {
    if (isFile(join(base, index))) {
      return join(base, index)
    }
  }
  return null
}

function probeRoots(roots: readonly string[], rest: string): string | null {
  for (const root of roots) {
    const found = probeModule(join(root, rest))
    if (found) {
      return found
    }
  }
  return null
}

function aliasRest(request: string, alias: string): string | null {
  return request.startsWith(`${alias}/`) ? request.slice(alias.length + 1) : null
}

function aliasSearchRoots(
  pairs: readonly OverrideRootPair[],
  request: string
): { roots: readonly string[]; rest: string } | null {
  for (const pair of pairs) {
    const upstreamRest = aliasRest(request, pair.upstreamAlias)
    if (upstreamRest !== null) {
      return { roots: [pair.upstreamRoot], rest: upstreamRest }
    }
    for (const alias of pair.aliases) {
      const rest = aliasRest(request, alias)
      if (rest !== null) {
        return { roots: [pair.overridesRoot, pair.upstreamRoot], rest }
      }
    }
  }
  return null
}

function relativeImportTwin(
  pairs: readonly OverrideRootPair[],
  importerFile: string,
  request: string
): string | null {
  if (!pairs.some((pair) => isInside(pair.upstreamRoot, importerFile))) {
    return null
  }
  const upstreamTarget = probeModule(resolve(dirname(importerFile), request))
  if (!upstreamTarget) {
    return null
  }
  const targetPair = pairs.find((pair) => isInside(pair.upstreamRoot, upstreamTarget))
  if (!targetPair) {
    return null
  }
  const twin = join(targetPair.overridesRoot, relative(targetPair.upstreamRoot, upstreamTarget))
  return isFile(twin) ? twin : null
}

function withoutPairAliases(
  alias: AliasOptions | undefined,
  names: readonly string[]
): AliasOptions | undefined {
  if (!alias) {
    return alias
  }
  if (Array.isArray(alias)) {
    return alias.filter((entry) => typeof entry.find !== 'string' || !names.includes(entry.find))
  }
  return Object.fromEntries(Object.entries(alias).filter(([find]) => !names.includes(find)))
}

function resolvedId(target: string | null, query: string): string | null {
  return target ? normalizePath(target) + query : null
}

function isRelativeRequest(request: string): boolean {
  return request.startsWith('./') || request.startsWith('../')
}

export function createUpstreamOverridesPlugin(rootPairs: readonly OverrideRootPair[]): Plugin {
  const pairs = rootPairs.map((pair) => ({
    ...pair,
    upstreamRoot: resolve(pair.upstreamRoot),
    overridesRoot: resolve(pair.overridesRoot)
  }))
  const pairAliases = pairs.flatMap((pair) => pair.aliases)
  return {
    name: 'orca-upstream-overrides',
    enforce: 'pre',
    config(config) {
      if (config.resolve) {
        config.resolve.alias = withoutPairAliases(config.resolve.alias, pairAliases)
      }
    },
    resolveId(source, importer) {
      const { path: request, query } = splitQuery(source)
      const aliased = aliasSearchRoots(pairs, request)
      if (aliased) {
        return resolvedId(probeRoots(aliased.roots, aliased.rest), query)
      }
      if (!importer || !isRelativeRequest(request)) {
        return null
      }
      const importerFile = splitQuery(importer).path
      const overridesPair = pairs.find((pair) => isInside(pair.overridesRoot, importerFile))
      if (overridesPair) {
        this.error(
          `relative import "${source}" in ${importerFile}: use ${overridesPair.aliases[0]}/ or ${overridesPair.upstreamAlias}/`
        )
      }
      return resolvedId(relativeImportTwin(pairs, importerFile, request), query)
    }
  }
}
