import { useMemo } from 'react'
import { useAppStore } from '@/store/index'
import type { AppState } from '@/store/types'
import { useRepoById } from '@/store/repos/use-repository-catalog'
import { useWorktreeById } from '@/store/workspaces/selection/use-selected-worktree'
import { selectFolderWorkspaces } from '@/store/workspaces/catalog/workspace-record-fields'
import { selectSidebarChildrenByParentIdentity } from '@/store/slices/worktrees/metadata/cross-store-lineage-parents'
import { useAppStoreWithHostStatuses } from '@/store/slices/runtime-status/views/use-runtime-status-view'
import { readRuntimeStatuses } from '@/store/slices/runtime-status/views/runtime-status-owner'
import { getExecutionHostIdForWorktree } from '@/lib/workspace/ownership/worktree-runtime-owner'
import { resolveWorktreeGitCopyNow } from '@/lib/workspace/ownership/worktree-git-copy'
import { resolveReviewRepository } from '@/lib/source-control/review/review-owner'
import { hasInteractiveActiveGitStatusConsumer } from '@/app-shell/platform/passive-macos-app-data-access'
import { getExplorerTreeView } from '@/store/slices/right-sidebar/right-sidebar-route'
import { getAttachedWorktreesForFolderWorkspace } from '@/components/right-sidebar/folder-workspaces/folder-workspace-attached-worktrees'
import type { SourceControlScope } from '@/components/right-sidebar/source-control/panel/worktree-scope'
import type { RuntimeGitContext } from '@/runtime/source-control/git/runtime-git-client-context'
import type { ExecutionHostId } from '@shared/execution-host/execution-host'
import type { FolderWorkspace } from '@shared/folder-workspaces/folder-workspace-types'
import type { Worktree } from '@shared/worktree/types'
import { isGitRepoKind } from '@shared/repository/repo-kind'
import type { GitStatusEntry } from '@shared/git/status/git-status-types'
import {
  buildSourceControlDisplaySections,
  groupSourceControlEntries,
  resolveSourceControlGroupOrder,
  type SourceControlDisplaySection
} from '@shared/source-control/listing/source-control-section-order'

export type ThreadDiffTarget = Readonly<{
  worktreeId: string
  worktreePath: string
  executionHostId: ExecutionHostId
  heading: Readonly<{ repo: string; worktree: string }> | null
}>

export type ThreadDiffScopedTarget = ThreadDiffTarget & Readonly<{ scope: SourceControlScope }>

export type ThreadDiffWorkspace = ThreadDiffTarget &
  Readonly<{
    entries: readonly GitStatusEntry[]
    sections: readonly SourceControlDisplaySection[]
    truncatedAt: number | null
  }>

export type ThreadDiffStatus =
  | Readonly<{ kind: 'loading' }>
  | Readonly<{ kind: 'error'; message: string }>
  | Readonly<{ kind: 'ready'; workspace: ThreadDiffWorkspace }>

type FolderScopeInputs = Pick<
  AppState,
  | 'activeWorkspaceKey'
  | 'activeWorktreeId'
  | 'activeWorkspaceExecutionHostId'
  | 'workspaceLineageByChildKey'
  | 'worktreeLineageById'
  | 'repos'
> &
  Readonly<{
    folderWorkspaces: readonly FolderWorkspace[]
    childrenByParentIdentity: ReadonlyMap<string, readonly Worktree[]>
  }>

function isFolderWorkspaceKey(key: string | null): boolean {
  return key?.startsWith('folder:') ?? false
}

function folderTargets(inputs: FolderScopeInputs): ThreadDiffScopedTarget[] {
  const resolution = getAttachedWorktreesForFolderWorkspace({
    activeWorkspaceKey: inputs.activeWorkspaceKey,
    activeWorktreeId: inputs.activeWorktreeId,
    executionHostId: inputs.activeWorkspaceExecutionHostId,
    folderWorkspaces: inputs.folderWorkspaces,
    childrenByParentIdentity: inputs.childrenByParentIdentity,
    workspaceLineageByChildKey: inputs.workspaceLineageByChildKey,
    worktreeLineageById: inputs.worktreeLineageById
  })
  const folder = resolution.folderWorkspace
  if (!folder) {
    return []
  }
  return resolution.owners.flatMap((owner) => {
    const repo = resolveReviewRepository(inputs.repos, owner.worktree)
    if (!repo || !isGitRepoKind(repo)) {
      return []
    }
    const scope = { ...owner, repo, placementWorkspaceId: `folder:${folder.id}` }
    return [
      {
        worktreeId: owner.worktreeId,
        worktreePath: owner.worktree.path,
        executionHostId: owner.executionHostId,
        heading: { repo: repo.displayName, worktree: owner.worktree.displayName },
        scope
      }
    ]
  })
}

export function threadDiffShowsWorktree(state: AppState, worktreeId: string): boolean {
  if (!isFolderWorkspaceKey(state.activeWorkspaceKey)) {
    return state.activeWorktreeId === worktreeId
  }
  return folderTargets({
    ...state,
    folderWorkspaces: selectFolderWorkspaces(state),
    childrenByParentIdentity: selectSidebarChildrenByParentIdentity(state, readRuntimeStatuses())
  }).some((target) => target.worktreeId === worktreeId)
}

export function useThreadDiffInFolderWorkspace(): boolean {
  return useAppStore((state) => isFolderWorkspaceKey(state.activeWorkspaceKey))
}

export function useThreadDiffWorktreeTarget(): ThreadDiffScopedTarget | null {
  const worktreeId = useAppStore((state) => state.activeWorktreeId)
  const worktree = useWorktreeById(worktreeId)
  const repo = useRepoById(worktree?.repoId ?? null)
  const executionHostId = useAppStore((state) =>
    worktreeId === null ? null : getExecutionHostIdForWorktree(state, worktreeId)
  )
  return useMemo(() => {
    if (
      worktreeId === null ||
      !worktree ||
      !repo ||
      !isGitRepoKind(repo) ||
      executionHostId === null
    ) {
      return null
    }
    return {
      worktreeId,
      worktreePath: worktree.path,
      executionHostId,
      heading: null,
      scope: {
        worktreeId,
        repoId: worktree.repoId,
        executionHostId,
        worktree,
        attachedAt: 0,
        repo,
        placementWorkspaceId: worktreeId
      }
    }
  }, [worktreeId, worktree, repo, executionHostId])
}

export function useActiveGitStatusWatched(target: ThreadDiffTarget | null): boolean {
  return useAppStore((state) =>
    hasInteractiveActiveGitStatusConsumer({
      activeWorktreeId: target?.worktreeId ?? null,
      worktreePath: target?.worktreePath ?? null,
      rightSidebarOpen: state.rightSidebarOpen,
      rightSidebarTab: state.rightSidebarEffectiveTab ?? state.rightSidebarTab,
      rightSidebarExplorerView: getExplorerTreeView(state),
      openFiles: state.openFiles
    })
  )
}

export function useThreadDiffFolderTargets(): readonly ThreadDiffScopedTarget[] {
  const activeWorkspaceKey = useAppStore((state) => state.activeWorkspaceKey)
  const activeWorktreeId = useAppStore((state) => state.activeWorktreeId)
  const activeWorkspaceExecutionHostId = useAppStore(
    (state) => state.activeWorkspaceExecutionHostId
  )
  const folderWorkspaces = useAppStore(selectFolderWorkspaces)
  const childrenByParentIdentity = useAppStoreWithHostStatuses(
    selectSidebarChildrenByParentIdentity
  )
  const workspaceLineageByChildKey = useAppStore((state) => state.workspaceLineageByChildKey)
  const worktreeLineageById = useAppStore((state) => state.worktreeLineageById)
  const repos = useAppStore((state) => state.repos)
  return useMemo(
    () =>
      folderTargets({
        activeWorkspaceKey,
        activeWorktreeId,
        activeWorkspaceExecutionHostId,
        folderWorkspaces,
        childrenByParentIdentity,
        workspaceLineageByChildKey,
        worktreeLineageById,
        repos
      }),
    [
      activeWorkspaceKey,
      activeWorktreeId,
      activeWorkspaceExecutionHostId,
      folderWorkspaces,
      childrenByParentIdentity,
      workspaceLineageByChildKey,
      worktreeLineageById,
      repos
    ]
  )
}

export function useThreadDiffStatus(target: ThreadDiffTarget): ThreadDiffStatus {
  const entries = useAppStore((state) => state.gitStatusByWorktree[target.worktreeId])
  const readError = useAppStore((state) => state.gitStatusReadErrorByWorktree[target.worktreeId])
  const truncatedAt = useAppStore(
    (state) => state.gitStatusHugeByWorktree[target.worktreeId]?.limit ?? null
  )
  const groupOrder = useAppStore((state) => state.settings?.sourceControlGroupOrder)
  return useMemo(() => {
    if (!entries) {
      return readError ? { kind: 'error', message: readError } : { kind: 'loading' }
    }
    const sections = buildSourceControlDisplaySections(
      groupSourceControlEntries(entries),
      resolveSourceControlGroupOrder(groupOrder)
    )
    return { kind: 'ready', workspace: { ...target, entries, sections, truncatedAt } }
  }, [target, entries, readError, truncatedAt, groupOrder])
}

export function opensInEditorOnly(entry: GitStatusEntry): boolean {
  return Boolean(entry.conflictKind && entry.conflictStatus)
}

export function threadDiffGitContext(target: ThreadDiffTarget): RuntimeGitContext | null {
  const copy = resolveWorktreeGitCopyNow(target.worktreeId, target.executionHostId)
  if (!copy) {
    return null
  }
  return {
    target: copy.transport,
    worktreeId: target.worktreeId,
    worktreePath: target.worktreePath,
    connectionId: copy.connectionId
  }
}
