import { ipcRenderer } from 'electron'
import { uiStateAndMenuCommandsApi as upstreamUiStateAndMenuCommandsApi } from '@upstream-preload/api/window-ui/ui-bridge-state-and-menu-commands'

type NewWorkspaceShortcutRequest = Readonly<{ draft?: true }>

function newWorkspaceShortcutRequest(raw: unknown): NewWorkspaceShortcutRequest {
  return typeof raw === 'object' && raw !== null && 'draft' in raw && raw.draft === true
    ? { draft: true }
    : {}
}

export const uiStateAndMenuCommandsApi = {
  ...upstreamUiStateAndMenuCommandsApi,
  onOpenNewWorkspace: (callback: (request: NewWorkspaceShortcutRequest) => void): (() => void) => {
    const listener = (_event: Electron.IpcRendererEvent, raw?: unknown): void =>
      callback(newWorkspaceShortcutRequest(raw))
    ipcRenderer.on('ui:openNewWorkspace', listener)
    return () => ipcRenderer.removeListener('ui:openNewWorkspace', listener)
  }
}
