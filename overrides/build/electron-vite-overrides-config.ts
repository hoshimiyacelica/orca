import { resolve } from 'node:path'
import type {
  ElectronViteConfigExport,
  ElectronViteConfigFnPromise,
  UserConfig
} from 'electron-vite'
import type { ConfigEnv, PluginOption } from 'vite'
import { createUpstreamOverridesPlugin, type OverrideRootPair } from './upstream-overrides-plugin'

const repoRoot = resolve(__dirname, '..', '..')

function rootPair(
  sourceDir: string,
  aliases: readonly string[],
  upstreamAlias: string
): OverrideRootPair {
  return {
    upstreamRoot: resolve(repoRoot, 'src', sourceDir),
    overridesRoot: resolve(repoRoot, 'overrides', sourceDir),
    aliases,
    upstreamAlias
  }
}

const SHARED_ROOT_PAIR = rootPair('shared', ['@shared'], '@upstream-shared')

const RENDERER_ROOT_PAIRS: readonly OverrideRootPair[] = [
  rootPair('renderer/src', ['@', '@renderer'], '@upstream'),
  SHARED_ROOT_PAIR
]

const MAIN_ROOT_PAIRS: readonly OverrideRootPair[] = [
  rootPair('main', ['@main'], '@upstream-main'),
  SHARED_ROOT_PAIR
]

const PRELOAD_ROOT_PAIRS: readonly OverrideRootPair[] = [
  rootPair('preload', ['@preload'], '@upstream-preload'),
  SHARED_ROOT_PAIR
]

function withOverridesPlugin(config: UserConfig): UserConfig {
  const main = config.main ?? {}
  const preload = config.preload ?? {}
  const renderer = config.renderer ?? {}
  const upstreamWorkerPlugins = renderer.worker?.plugins
  return {
    ...config,
    main: {
      ...main,
      plugins: [createUpstreamOverridesPlugin(MAIN_ROOT_PAIRS), ...(main.plugins ?? [])]
    },
    preload: {
      ...preload,
      plugins: [createUpstreamOverridesPlugin(PRELOAD_ROOT_PAIRS), ...(preload.plugins ?? [])],
      build: { ...preload.build, minify: 'oxc' }
    },
    renderer: {
      ...renderer,
      plugins: [createUpstreamOverridesPlugin(RENDERER_ROOT_PAIRS), ...(renderer.plugins ?? [])],
      worker: {
        ...renderer.worker,
        plugins: (): PluginOption[] => [
          createUpstreamOverridesPlugin(RENDERER_ROOT_PAIRS),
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
