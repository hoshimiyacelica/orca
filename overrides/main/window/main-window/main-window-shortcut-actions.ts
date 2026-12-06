import type { BrowserWindow } from 'electron'
import { sendResolvedWindowShortcutAction as sendUpstreamWindowShortcutAction } from '@upstream-main/window/main-window/main-window-shortcut-actions'
import type { WindowShortcutAction } from '@shared/keybindings/window-shortcut-policy'

export function sendResolvedWindowShortcutAction(
  mainWindow: BrowserWindow,
  action: WindowShortcutAction,
  onBeforeReload?: (options: { ignoreCache: boolean; webContentsId: number }) => void,
  options?: { preferBrowserAddressBar?: boolean }
): void {
  if (action.type === 'openNewWorkspace' && action.draft) {
    mainWindow.webContents.send('ui:openNewWorkspace', { draft: true })
    return
  }
  sendUpstreamWindowShortcutAction(mainWindow, action, onBeforeReload, options)
}
