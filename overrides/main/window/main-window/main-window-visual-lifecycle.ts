import type { BrowserWindow } from 'electron'
import {
  TRAFFIC_LIGHT_RADIUS,
  TRAFFIC_LIGHT_X
} from '@upstream-main/window/main-window/main-window-visual-lifecycle'

export {
  forceRepaint,
  installMacosVisibilityRepaint,
  MIN_HEIGHT,
  MIN_WIDTH,
  TRAFFIC_LIGHT_RADIUS,
  TRAFFIC_LIGHT_X
} from '@upstream-main/window/main-window/main-window-visual-lifecycle'

export const TITLEBAR_CSS_CENTER = 22

export function syncTrafficLightPosition(win: BrowserWindow, zoomFactor: number): void {
  if (process.platform !== 'darwin' || win.isDestroyed()) {
    return
  }
  const y = Math.round(TITLEBAR_CSS_CENTER * zoomFactor - TRAFFIC_LIGHT_RADIUS)
  win.setWindowButtonPosition({ x: TRAFFIC_LIGHT_X, y })
}
