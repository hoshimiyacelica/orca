import { useEffect } from 'react'
import { useAppStore } from '@/store/index'
import type { AppState } from '@/store/types'
import type { GitStagingArea, GitStatusEntry } from '@shared/git/status/git-status-types'
import { mapThreadDockSelections } from '@/features/thread-workspace/thread-dock-store'

export type ThreadDiffSelection = Readonly<{
  worktreeId: string
  path: string
  area: GitStagingArea
}>

export const THREAD_DIFF_PREVIEW_SELECTOR = '[data-thread-diff-preview]'

export function threadDiffEntryKey(
  worktreeId: string,
  entry: Pick<GitStatusEntry, 'path' | 'area'>
): string {
  return `${worktreeId}:${entry.area}:${entry.path}`
}

export function resolveThreadDiffEntry(
  entries: readonly GitStatusEntry[] | undefined,
  selection: ThreadDiffSelection | null
): GitStatusEntry | null {
  if (!entries || selection === null) {
    return null
  }
  return (
    entries.find((entry) => entry.path === selection.path && entry.area === selection.area) ??
    entries.find((entry) => entry.path === selection.path) ??
    null
  )
}

function followSelections(worktreeId: string, state: AppState): void {
  const entries = state.gitStatusByWorktree[worktreeId]
  if (!entries) {
    return
  }
  const truncated = state.gitStatusHugeByWorktree[worktreeId] !== undefined
  mapThreadDockSelections('diff', worktreeId, (selection) => {
    const entry = resolveThreadDiffEntry(entries, selection)
    if (entry) {
      return entry.path === selection.path && entry.area === selection.area
        ? selection
        : { worktreeId, path: entry.path, area: entry.area }
    }
    return truncated ? selection : null
  })
}

export function useThreadDiffSelectionFollow(): void {
  useEffect(() => {
    const initial = useAppStore.getState()
    for (const worktreeId of Object.keys(initial.gitStatusByWorktree)) {
      followSelections(worktreeId, initial)
    }
    return useAppStore.subscribe((state, previous) => {
      if (state.gitStatusByWorktree === previous.gitStatusByWorktree) {
        return
      }
      for (const [worktreeId, entries] of Object.entries(state.gitStatusByWorktree)) {
        if (entries !== previous.gitStatusByWorktree[worktreeId]) {
          followSelections(worktreeId, state)
        }
      }
    })
  }, [])
}
