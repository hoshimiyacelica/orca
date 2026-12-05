import { resolve } from 'node:path'
import type { Plugin, Rollup } from 'vite'
import { MAIN_BUILD_ENTRY_POINTS } from '../../config/build-plugins/main-build-entry-points'
import {
  createMainChunkGrouping,
  UNPACKED_CHUNK_PREFIX,
  UNPACKED_MAIN_WORKER_ENTRY_NAMES,
  type MainChunkGrouping
} from '../../config/build-plugins/main-chunk-groups'

export const MAIN_CHUNK_GROUPING_PLUGIN_NAME = 'orca-main-chunk-groups'

const CLI_STARTUP_CHUNK = `${UNPACKED_CHUNK_PREFIX}cli-startup`
const CLI_WORKER_SHARED_CHUNK = `${UNPACKED_CHUNK_PREFIX}cli-worker-shared`
const CLI_WORKER_SHARED_PRIORITY = 52

const NON_DAEMON_WORKER_ENTRY_NAMES = UNPACKED_MAIN_WORKER_ENTRY_NAMES.filter(
  (name) => name !== 'daemon-entry'
)

type ModuleInfoLookup = (id: string) => Rollup.ModuleInfo | null

function collectReachableModules(
  startIds: Iterable<string>,
  getModuleInfo: ModuleInfoLookup
): Set<string> {
  const visited = new Set<string>()
  const stack = [...startIds]
  while (stack.length > 0) {
    const id = stack.pop()!
    const info = visited.has(id) ? null : getModuleInfo(id)
    if (!info) {
      continue
    }
    visited.add(id)
    for (const dep of [...info.importedIds, ...info.dynamicallyImportedIds]) {
      if (!visited.has(dep)) {
        stack.push(dep)
      }
    }
  }
  return visited
}

function entryIdsNamed(
  names: readonly string[],
  moduleIds: Iterable<string>,
  getModuleInfo: ModuleInfoLookup
): string[] {
  const wantedPaths = new Set(names.map((name) => MAIN_BUILD_ENTRY_POINTS[name]))
  return [...moduleIds].filter((id) => getModuleInfo(id)?.isEntry && wantedPaths.has(resolve(id)))
}

function hookHandler<T extends (...args: never[]) => unknown>(
  hook: T | { handler: T } | undefined
): T | undefined {
  return typeof hook === 'function' ? hook : hook?.handler
}

export function createForkMainChunkGrouping(): MainChunkGrouping {
  const upstream = createMainChunkGrouping()
  const upstreamBuildEnd = hookHandler(upstream.plugin.buildEnd)
  const isUpstreamCliStartup = upstream.codeSplitting.groups.find(
    (group) => group.name === CLI_STARTUP_CHUNK
  )?.test
  if (!isUpstreamCliStartup) {
    throw new Error(`upstream main chunk groups no longer define ${CLI_STARTUP_CHUNK}`)
  }
  const cliWorkerSharedIds = new Set<string>()

  const plugin: Plugin = {
    name: MAIN_CHUNK_GROUPING_PLUGIN_NAME,
    async buildEnd(error) {
      await upstreamBuildEnd?.call(this, error)
      cliWorkerSharedIds.clear()
      const getModuleInfo: ModuleInfoLookup = (id) => this.getModuleInfo(id)
      const workerIds = collectReachableModules(
        entryIdsNamed(NON_DAEMON_WORKER_ENTRY_NAMES, this.getModuleIds(), getModuleInfo),
        getModuleInfo
      )
      for (const id of workerIds) {
        if (isUpstreamCliStartup(id)) {
          cliWorkerSharedIds.add(id)
        }
      }
    }
  }

  return {
    plugin,
    codeSplitting: {
      groups: [
        ...upstream.codeSplitting.groups.map((group) =>
          group.name === CLI_STARTUP_CHUNK
            ? { ...group, test: (id: string) => group.test(id) && !cliWorkerSharedIds.has(id) }
            : group
        ),
        {
          name: CLI_WORKER_SHARED_CHUNK,
          priority: CLI_WORKER_SHARED_PRIORITY,
          test: (id: string) => cliWorkerSharedIds.has(id)
        }
      ]
    },
    chunkFileNames: upstream.chunkFileNames
  }
}
