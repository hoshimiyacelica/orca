import { useAppStore } from '@/store'
import { openHeaderCreateComposer } from '@/components/sidebar/worktree-list/rows/header-create-workspace-target'
import type { ExecutionHostId } from '@shared/execution-host/execution-host'
import type { Repo } from '@shared/repository/repo-types'
import {
  folderDraftTarget,
  projectDraftTarget,
  resolveThreadDraftTarget,
  worktreeDraftTarget
} from '@/features/thread-draft/thread-draft-target'
import { focusThreadDraft, openThreadDraft } from '@/features/thread-draft/open-thread-draft'

export function openProjectNewChat(repo: Repo): void {
  const target = projectDraftTarget(useAppStore.getState(), repo)
  if (!target) {
    openHeaderCreateComposer(repo, { pinHost: true })
    return
  }
  openThreadDraft({ target, reason: 'group' })
}

export function openNewChatInFolderWorkspace(folderWorkspaceId: string): boolean {
  const target = folderDraftTarget(useAppStore.getState(), folderWorkspaceId)
  if (!target) {
    return false
  }
  openThreadDraft({ target, reason: 'group' })
  return true
}

export function openNewChat(): void {
  if (focusThreadDraft()) {
    return
  }
  openThreadDraft(resolveThreadDraftTarget(useAppStore.getState()))
}

export function openNewChatInWorkspace(workspaceId: string, hostId: ExecutionHostId): void {
  const target = worktreeDraftTarget(useAppStore.getState(), workspaceId, hostId)
  if (target) {
    openThreadDraft({ target, reason: 'group' })
  }
}
