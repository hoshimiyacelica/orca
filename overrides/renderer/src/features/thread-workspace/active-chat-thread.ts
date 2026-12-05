import { selectWorktreeCenterMode } from '@/app-shell/shell-center-mode'
import { selectWorktreeCreationSurfaceShown } from '@/lib/workspace/creation/worktree-creation-surface'
import { selectActiveTabForWorktree } from '@/store/slices/tabs/active-tab-selection'
import type { AppState } from '@/store/types'
import { useAppStore } from '@/store/index'
import { chatPaneKey } from '@shared/agent-session/view/chat-pane-address'
import { isStructuredTab } from '@shared/agent-session/view/structured-agent-session-tab'

export function selectActiveChatThreadPaneKey(state: AppState): string | null {
  const worktreeId = state.activeWorktreeId
  if (state.activeView !== 'terminal' || !worktreeId || selectWorktreeCreationSurfaceShown(state)) {
    return null
  }
  if (selectWorktreeCenterMode(state, worktreeId) !== 'chat') {
    return null
  }
  const tab = selectActiveTabForWorktree(state, worktreeId)
  return tab && isStructuredTab(tab) ? chatPaneKey(tab.entityId) : null
}

export function useActiveChatDock(paneKey: string): boolean {
  return useAppStore((state) => selectActiveChatThreadPaneKey(state) === paneKey)
}
