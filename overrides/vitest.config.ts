import { resolve } from 'node:path'
import { defineConfig, type ViteUserConfig } from 'vitest/config'
import { vitestBaseConfig } from '../config/vitest.config'
import {
  createUpstreamOverridesPlugin,
  type OverrideRootPair
} from './build/upstream-overrides-plugin'

const repoRoot = resolve(import.meta.dirname, '..')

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

const OVERRIDE_ROOT_PAIRS: readonly OverrideRootPair[] = [
  rootPair('renderer/src', ['@', '@renderer'], '@upstream'),
  rootPair('main', ['@main'], '@upstream-main'),
  rootPair('preload', ['@preload'], '@upstream-preload'),
  rootPair('shared', ['@shared'], '@upstream-shared')
]

const overridesTestConfig: ViteUserConfig = {
  ...vitestBaseConfig,
  root: repoRoot,
  plugins: [
    createUpstreamOverridesPlugin(OVERRIDE_ROOT_PAIRS),
    ...(vitestBaseConfig.plugins ?? [])
  ],
  test: {
    ...vitestBaseConfig.test,
    include: ['overrides/**/*.test.{ts,tsx}']
  }
}

export default defineConfig(overridesTestConfig)
