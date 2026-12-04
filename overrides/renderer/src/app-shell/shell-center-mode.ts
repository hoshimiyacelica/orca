import { selectActiveTabForWorktree } from '@/store/slices/tabs/active-tab-selection'
import type { AppState } from '@/store/types'
import { isStructuredTab } from '@shared/agent-session/view/structured-agent-session-tab'

export type ShellCenterMode = 'chat' | 'workspace'

export function selectWorktreeCenterMode(state: AppState, worktreeId: string): ShellCenterMode {
  if (state.layoutByWorktree[worktreeId]?.type === 'split') {
    return 'workspace'
  }
  const activeTab = selectActiveTabForWorktree(state, worktreeId)
  return activeTab !== null && isStructuredTab(activeTab) ? 'chat' : 'workspace'
}
