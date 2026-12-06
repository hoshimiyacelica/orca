import type { AppState } from '@/store/types'
import { projectChatWorktree } from '@/components/sidebar-chats/project-chat-worktree'
import { getRepoExecutionHostId, type ExecutionHostId } from '@shared/execution-host/execution-host'
import { getRepoIdFromWorktreeId } from '@shared/worktree/id'
import { folderWorkspaceKey, parseWorkspaceKey } from '@shared/workspace/identity/workspace-scope'
import { getFolderWorkspaceHostId } from '@shared/folder-workspaces/folder-workspace-host-id'
import { withoutHiddenRepos } from '@shared/project/catalog/hidden-projects'
import type { Repo } from '@shared/repository/repo-types'
import type {
  ThreadDraftReason,
  ThreadDraftTarget,
  ThreadDraftWorkspaceTarget
} from '@/features/thread-draft/thread-draft-model'

export type ThreadDraftTargetSource = Pick<
  AppState,
  | 'repos'
  | 'worktreesByRepo'
  | 'folderWorkspaces'
  | 'projectGroups'
  | 'filterRepoIds'
  | 'activeWorktreeId'
>

export type ResolvedThreadDraftTarget = Readonly<{
  target: ThreadDraftTarget
  reason: ThreadDraftReason
}>

export function projectDraftTarget(
  source: ThreadDraftTargetSource,
  repo: Repo
): ThreadDraftWorkspaceTarget | null {
  const hostId = getRepoExecutionHostId(repo)
  const worktree = projectChatWorktree(source.worktreesByRepo[repo.id] ?? [], repo, hostId)
  return worktree
    ? { kind: 'workspace', workspaceId: worktree.id, hostId, label: repo.displayName }
    : null
}

export function folderDraftTarget(
  source: ThreadDraftTargetSource,
  folderWorkspaceId: string
): ThreadDraftWorkspaceTarget | null {
  const folder = source.folderWorkspaces.find(
    (candidate) => candidate.id === folderWorkspaceId && !candidate.isArchived
  )
  return folder
    ? {
        kind: 'workspace',
        workspaceId: folderWorkspaceKey(folder.id),
        hostId: getFolderWorkspaceHostId(folder, source.projectGroups),
        label: folder.name
      }
    : null
}

export function worktreeDraftTarget(
  source: ThreadDraftTargetSource,
  workspaceId: string,
  hostId: ExecutionHostId
): ThreadDraftWorkspaceTarget | null {
  const repoId = getRepoIdFromWorktreeId(workspaceId)
  const repo = source.repos.find((candidate) => candidate.id === repoId)
  const worktree = (source.worktreesByRepo[repoId] ?? []).find(
    (candidate) => candidate.id === workspaceId && !candidate.isArchived
  )
  if (!repo || !worktree) {
    return null
  }
  const label = worktree.isMainWorktree
    ? repo.displayName
    : `${repo.displayName} › ${worktree.displayName}`
  return { kind: 'workspace', workspaceId, hostId, label }
}

function scopedRepo(source: ThreadDraftTargetSource): Repo | null {
  const listed = withoutHiddenRepos(source.repos)
  const scoped = listed.filter((repo) => source.filterRepoIds.includes(repo.id))
  return scoped.length === 1 ? scoped[0] : null
}

function recentTarget(source: ThreadDraftTargetSource): ThreadDraftWorkspaceTarget | null {
  const activeId = source.activeWorktreeId
  if (!activeId) {
    return null
  }
  const scope = parseWorkspaceKey(activeId)
  if (scope?.type === 'folder') {
    return folderDraftTarget(source, scope.folderWorkspaceId)
  }
  const repo = source.repos.find((candidate) => candidate.id === getRepoIdFromWorktreeId(activeId))
  return repo ? projectDraftTarget(source, repo) : null
}

export function resolveThreadDraftTarget(
  source: ThreadDraftTargetSource
): ResolvedThreadDraftTarget {
  const scoped = scopedRepo(source)
  const scopedTarget = scoped ? projectDraftTarget(source, scoped) : null
  if (scopedTarget) {
    return { target: scopedTarget, reason: 'scope' }
  }
  const recent = recentTarget(source)
  if (recent) {
    return { target: recent, reason: 'recent' }
  }
  return { target: { kind: 'unselected' }, reason: 'none' }
}
