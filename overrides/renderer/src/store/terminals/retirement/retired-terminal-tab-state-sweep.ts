import {
  sweepRetiredTerminalTabState as sweepUpstreamRetiredTerminalTabState,
  type RetiredTerminalTabSweepActions
} from '@upstream/store/terminals/retirement/retired-terminal-tab-state-sweep'
import { announceClosedTerminalTab } from '@/features/thread-workspace/closed-terminal-tab-events'

export {
  buildRetiredTerminalTabStateSweepPatch,
  type RetiredTerminalTabSweepActions,
  type RetiredTerminalTabSweepState
} from '@upstream/store/terminals/retirement/retired-terminal-tab-state-sweep'

export function sweepRetiredTerminalTabState(
  actions: RetiredTerminalTabSweepActions,
  tabId: string,
  worktreeId?: string | null
): void {
  sweepUpstreamRetiredTerminalTabState(actions, tabId, worktreeId)
  announceClosedTerminalTab(tabId, worktreeId ?? null)
}
