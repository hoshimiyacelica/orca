import upstreamConfig from './electron.vite.config.ts'
import { withUpstreamOverrides } from './overrides/build/electron-vite-overrides-config.ts'

export default withUpstreamOverrides(upstreamConfig)
