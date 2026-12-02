import { resolve } from 'node:path'
import type {
  ElectronViteConfigExport,
  ElectronViteConfigFnPromise,
  UserConfig
} from 'electron-vite'
import type { ConfigEnv, PluginOption } from 'vite'
import {
  createUpstreamOverridesPlugin,
  type UpstreamOverridesOptions
} from './upstream-overrides-plugin'

const repoRoot = resolve(__dirname, '..', '..')

export const UPSTREAM_OVERRIDES_OPTIONS: UpstreamOverridesOptions = {
  upstreamRoot: resolve(repoRoot, 'src/renderer/src'),
  overridesRoot: resolve(repoRoot, 'overrides/renderer/src'),
  sourceAliases: ['@', '@renderer'],
  upstreamAlias: '@upstream',
  passthroughAliases: { '@shared': resolve(repoRoot, 'src/shared') }
}

function withOverridesPlugin(config: UserConfig): UserConfig {
  const renderer = config.renderer ?? {}
  const upstreamWorkerPlugins = renderer.worker?.plugins
  return {
    ...config,
    renderer: {
      ...renderer,
      plugins: [
        createUpstreamOverridesPlugin(UPSTREAM_OVERRIDES_OPTIONS),
        ...(renderer.plugins ?? [])
      ],
      worker: {
        ...renderer.worker,
        plugins: (): PluginOption[] => [
          createUpstreamOverridesPlugin(UPSTREAM_OVERRIDES_OPTIONS),
          ...(upstreamWorkerPlugins?.() ?? [])
        ]
      }
    }
  }
}

export function withUpstreamOverrides(
  upstream: ElectronViteConfigExport
): ElectronViteConfigFnPromise {
  return async (env: ConfigEnv) =>
    withOverridesPlugin(await (typeof upstream === 'function' ? upstream(env) : upstream))
}
