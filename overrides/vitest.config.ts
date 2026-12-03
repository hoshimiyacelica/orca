import { defineConfig } from 'vitest/config'
import { createUpstreamOverridesPlugin } from './build/upstream-overrides-plugin'
import { UPSTREAM_OVERRIDES_OPTIONS } from './build/electron-vite-overrides-config'

export default defineConfig({
  root: __dirname,
  plugins: [createUpstreamOverridesPlugin(UPSTREAM_OVERRIDES_OPTIONS)],
  test: {
    environment: 'node',
    include: ['renderer/src/**/*.test.ts']
  }
})
