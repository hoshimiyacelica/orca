import { useMemo } from 'react'
import { useAppStore } from '@/store/index'
import { useRepoById } from '@/store/repos/use-repository-catalog'
import { useWorktreeById } from '@/store/workspaces/selection/use-selected-worktree'
import { getExecutionHostIdForWorktree } from '@/lib/workspace/ownership/worktree-runtime-owner'
import { resolveWorktreeGitCopyNow } from '@/lib/workspace/ownership/worktree-git-copy'
import type { RuntimeGitContext } from '@/runtime/source-control/git/runtime-git-client-context'
import { isGitRepoKind } from '@shared/repository/repo-kind'
import type { GitStatusEntry } from '@shared/git/status/git-status-types'
import {
  buildSourceControlDisplaySections,
  groupSourceControlEntries,
  resolveSourceControlGroupOrder,
  type SourceControlDisplaySection
} from '@shared/source-control/listing/source-control-section-order'
import type { ThreadDiffSelection } from '@/features/thread-workspace/thread-dock-store'

export type ThreadDiffWorkspace = Readonly<{
  worktreeId: string
  worktreePath: string
  entries: readonly GitStatusEntry[]
  sections: readonly SourceControlDisplaySection[]
}>

export type ThreadDiffSource =
  | Readonly<{ kind: 'unavailable' }>
  | Readonly<{ kind: 'loading' }>
  | Readonly<{ kind: 'error'; message: string }>
  | Readonly<{ kind: 'ready'; workspace: ThreadDiffWorkspace }>

export function useThreadDiffSource(): ThreadDiffSource {
  const worktreeId = useAppStore((state) =>
    state.activeWorkspaceKey?.startsWith('folder:') ? null : state.activeWorktreeId
  )
  const worktree = useWorktreeById(worktreeId)
  const repo = useRepoById(worktree?.repoId ?? null)
  const entries = useAppStore((state) =>
    worktreeId === null ? undefined : state.gitStatusByWorktree[worktreeId]
  )
  const readError = useAppStore((state) =>
    worktreeId === null ? undefined : state.gitStatusReadErrorByWorktree[worktreeId]
  )
  const groupOrder = useAppStore((state) => state.settings?.sourceControlGroupOrder)
  return useMemo(() => {
    if (worktreeId === null || !worktree || !repo || !isGitRepoKind(repo)) {
      return { kind: 'unavailable' }
    }
    if (!entries) {
      return readError ? { kind: 'error', message: readError } : { kind: 'loading' }
    }
    const sections = buildSourceControlDisplaySections(
      groupSourceControlEntries(entries),
      resolveSourceControlGroupOrder(groupOrder)
    )
    return {
      kind: 'ready',
      workspace: { worktreeId, worktreePath: worktree.path, entries, sections }
    }
  }, [worktreeId, worktree, repo, entries, readError, groupOrder])
}

export function threadDiffEntryKey(entry: ThreadDiffSelection): string {
  return `${entry.area}:${entry.path}`
}

export function opensInEditorOnly(entry: GitStatusEntry): boolean {
  return Boolean(entry.conflictKind && entry.conflictStatus)
}

function matchesSelection(entry: GitStatusEntry, selection: ThreadDiffSelection): boolean {
  return entry.path === selection.path && entry.area === selection.area
}

export function threadDiffPreviewShown(selection: ThreadDiffSelection | null): boolean {
  const state = useAppStore.getState()
  const entries =
    state.activeWorktreeId === null ? undefined : state.gitStatusByWorktree[state.activeWorktreeId]
  return (
    selection !== null && (entries?.some((entry) => matchesSelection(entry, selection)) ?? false)
  )
}

export function findThreadDiffEntry(
  workspace: ThreadDiffWorkspace,
  selection: ThreadDiffSelection | null
): GitStatusEntry | null {
  if (selection === null) {
    return null
  }
  return workspace.entries.find((entry) => matchesSelection(entry, selection)) ?? null
}

export function threadDiffGitContext(workspace: ThreadDiffWorkspace): RuntimeGitContext | null {
  const copy = resolveWorktreeGitCopyNow(
    workspace.worktreeId,
    getExecutionHostIdForWorktree(useAppStore.getState(), workspace.worktreeId)
  )
  if (!copy) {
    return null
  }
  return {
    target: copy.transport,
    worktreeId: workspace.worktreeId,
    worktreePath: workspace.worktreePath,
    connectionId: copy.connectionId
  }
}
