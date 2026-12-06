import {
  resolveWindowShortcutAction as resolveUpstreamWindowShortcutAction,
  type WindowShortcutAction as UpstreamWindowShortcutAction,
  type WindowShortcutInput,
  type WindowShortcutResolveOptions
} from '@upstream-shared/keybindings/window-shortcut-policy'
import type { KeybindingOverrides } from '@upstream-shared/keybindings/types'

export {
  getWindowShortcutActionId,
  isRecentTabSwitcherCommitRelease,
  isWindowShortcutModifierChord,
  matchesRecentTabSwitcherChord,
  nativeZoomCommandMatchesKeybindings,
  windowShortcutActionCapturesTerminal,
  type WindowShortcutInput,
  type WindowShortcutResolveOptions
} from '@upstream-shared/keybindings/window-shortcut-policy'

export type NewWorkspaceShortcutRequest = Readonly<{ draft?: true }>

export type WindowShortcutAction =
  | Exclude<UpstreamWindowShortcutAction, { type: 'openNewWorkspace' }>
  | ({ type: 'openNewWorkspace' } & NewWorkspaceShortcutRequest)

export function resolveWindowShortcutAction(
  input: WindowShortcutInput,
  platform: NodeJS.Platform,
  keybindings?: KeybindingOverrides,
  resolveOptions: WindowShortcutResolveOptions = {}
): WindowShortcutAction | null {
  const action = resolveUpstreamWindowShortcutAction(input, platform, keybindings, resolveOptions)
  if (action?.type !== 'openNewWorkspace' || (input.shift ?? input.shiftKey) === true) {
    return action
  }
  return { type: 'openNewWorkspace', draft: true }
}
