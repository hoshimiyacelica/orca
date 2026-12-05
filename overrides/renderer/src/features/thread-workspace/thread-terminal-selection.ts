import { useEffect } from 'react'
import { mapThreadDockSelections } from '@/features/thread-workspace/thread-dock-store'
import { subscribeClosedTerminalTabs } from '@/features/thread-workspace/closed-terminal-tab-events'

export type ThreadTerminalSelection = Readonly<{ worktreeId: string; tabId: string }>

export function useThreadTerminalSelectionPrune(): void {
  useEffect(
    () =>
      subscribeClosedTerminalTabs((tabId, worktreeId) => {
        if (worktreeId !== null) {
          mapThreadDockSelections('terminal', worktreeId, (selection) =>
            selection.tabId === tabId ? null : selection
          )
        }
      }),
    []
  )
}
