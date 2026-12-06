import {
  getWorktreeExecutionHostId,
  type ExecutionHostId
} from '@shared/execution-host/execution-host'
import type { Repo } from '@shared/repository/repo-types'
import type { Worktree } from '@shared/worktree/types'

export function projectChatWorktree(
  worktrees: readonly Worktree[],
  repo: Repo,
  hostId: ExecutionHostId
): Worktree | null {
  const live = worktrees.filter(
    (worktree) => !worktree.isArchived && getWorktreeExecutionHostId(worktree, repo) === hostId
  )
  return live.find((worktree) => worktree.isMainWorktree) ?? live[0] ?? null
}
