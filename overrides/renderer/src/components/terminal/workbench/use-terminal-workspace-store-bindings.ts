import { useTerminalWorkspaceStoreBindings as useUpstreamTerminalWorkspaceStoreBindings } from '@upstream/components/terminal/workbench/use-terminal-workspace-store-bindings'
import { useActivityTerminalPortals } from '@/components/activity/terminal-portal/activity-terminal-portal'
import type { TerminalWorkspaceFoundation } from '@/components/terminal/workbench/use-terminal-workspace-foundation'
import { useThreadTerminalPortalShown } from '@/features/thread-workspace/thread-terminal-portal'

export function useTerminalWorkspaceStoreBindings(controller: TerminalWorkspaceFoundation) {
  const bindings = useUpstreamTerminalWorkspaceStoreBindings(controller)
  const threadTerminalShown = useThreadTerminalPortalShown()
  const activityTerminalPortals = useActivityTerminalPortals(
    controller.activeView === 'activity' || threadTerminalShown
  )
  return { ...bindings, activityTerminalPortals }
}

export type TerminalWorkspaceStoreController = TerminalWorkspaceFoundation &
  ReturnType<typeof useTerminalWorkspaceStoreBindings>
