import { existsSync, statSync } from 'node:fs'
import { dirname, isAbsolute, join, relative, resolve } from 'node:path'
import { normalizePath, type AliasOptions, type Plugin } from 'vite'

export type UpstreamOverridesOptions = {
  upstreamRoot: string
  overridesRoot: string
  sourceAliases: readonly string[]
  upstreamAlias: string
  passthroughAliases: Readonly<Record<string, string>>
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

function overrideTwin(options: UpstreamOverridesOptions, upstreamFile: string): string | null {
  const twin = join(options.overridesRoot, relative(options.upstreamRoot, upstreamFile))
  return isFile(twin) ? twin : null
}

function withoutSourceAliases(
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

function aliasRest(request: string, alias: string): string | null {
  return request.startsWith(`${alias}/`) ? request.slice(alias.length + 1) : null
}

function resolvedId(target: string | null, query: string): string | null {
  return target ? normalizePath(target) + query : null
}

export function createUpstreamOverridesPlugin(options: UpstreamOverridesOptions): Plugin {
  const roots: UpstreamOverridesOptions = {
    ...options,
    upstreamRoot: resolve(options.upstreamRoot),
    overridesRoot: resolve(options.overridesRoot)
  }
  return {
    name: 'orca-upstream-overrides',
    enforce: 'pre',
    config(config) {
      if (config.resolve) {
        config.resolve.alias = withoutSourceAliases(config.resolve.alias, roots.sourceAliases)
      }
    },
    resolveId(source, importer) {
      const { path: request, query } = splitQuery(source)
      const upstreamRest = aliasRest(request, roots.upstreamAlias)
      if (upstreamRest !== null) {
        return resolvedId(probeModule(join(roots.upstreamRoot, upstreamRest)), query)
      }
      for (const [alias, root] of Object.entries(roots.passthroughAliases)) {
        const rest = aliasRest(request, alias)
        if (rest !== null) {
          return resolvedId(probeModule(join(resolve(root), rest)), query)
        }
      }
      for (const alias of roots.sourceAliases) {
        const rest = aliasRest(request, alias)
        if (rest !== null) {
          return resolvedId(
            probeModule(join(roots.overridesRoot, rest)) ??
              probeModule(join(roots.upstreamRoot, rest)),
            query
          )
        }
      }
      if (!importer || !(request.startsWith('./') || request.startsWith('../'))) {
        return null
      }
      const importerFile = splitQuery(importer).path
      if (isInside(roots.overridesRoot, importerFile)) {
        this.error(`relative import "${source}" in ${importerFile}: use @/ or @upstream/`)
      }
      if (!isInside(roots.upstreamRoot, importerFile)) {
        return null
      }
      const upstreamTarget = probeModule(resolve(dirname(importerFile), request))
      if (!upstreamTarget || !isInside(roots.upstreamRoot, upstreamTarget)) {
        return null
      }
      return resolvedId(overrideTwin(roots, upstreamTarget), query)
    }
  }
}
