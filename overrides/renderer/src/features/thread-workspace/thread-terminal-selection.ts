import { useEffect } from 'react'
import { useAppStore } from '@/store/index'
import type { AppState } from '@/store/types'
import { mapThreadDockSelections } from '@/features/thread-workspace/thread-dock-store'

export type ThreadTerminalSelection = Readonly<{ worktreeId: string; tabId: string }>

function pruneSelections(worktreeId: string, state: AppState): void {
  const tabs = state.tabsByWorktree[worktreeId] ?? []
  mapThreadDockSelections('terminal', worktreeId, (selection) =>
    tabs.some((tab) => tab.id === selection.tabId) ? selection : null
  )
}

export function useThreadTerminalSelectionPrune(): void {
  useEffect(() => {
    const initial = useAppStore.getState()
    if (initial.workspaceSessionReady !== false) {
      for (const worktreeId of Object.keys(initial.tabsByWorktree)) {
        pruneSelections(worktreeId, initial)
      }
    }
    return useAppStore.subscribe((state, previous) => {
      const becameReady = previous.workspaceSessionReady === false
      if (
        state.workspaceSessionReady === false ||
        (!becameReady && state.tabsByWorktree === previous.tabsByWorktree)
      ) {
        return
      }
      for (const worktreeId of new Set([
        ...Object.keys(previous.tabsByWorktree),
        ...Object.keys(state.tabsByWorktree)
      ])) {
        if (
          becameReady ||
          state.tabsByWorktree[worktreeId] !== previous.tabsByWorktree[worktreeId]
        ) {
          pruneSelections(worktreeId, state)
        }
      }
    })
  }, [])
}
