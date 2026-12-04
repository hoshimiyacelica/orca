import {
  isAiVaultSessionResumableContent,
  type AiVaultSession
} from '@shared/ai-vault/contracts/ai-vault-types'
import type { AiVaultSessionResumeActions } from '@/components/right-sidebar/ai-vault/session-actions/ai-vault-session-resume'

export type SessionResumeTargetActions = {
  worktree: { visible: boolean; disabled: boolean; worktreeId: string | null }
  newTab: { visible: boolean; disabled: boolean }
}

export function resolveSessionResumeTargetActions(
  session: AiVaultSession,
  resumeActions: AiVaultSessionResumeActions
): SessionResumeTargetActions {
  const resumable = isAiVaultSessionResumableContent(session)
  const worktreeId = resumeActions.worktree.worktreeId
  return {
    worktree: {
      visible: resumable && Boolean(worktreeId),
      disabled:
        resumeActions.worktree.disabled &&
        (!session.structuredSession || resumeActions.newTab.disabled),
      worktreeId
    },
    newTab: {
      visible:
        resumable &&
        (!worktreeId || (!session.structuredSession && Boolean(resumeActions.newTab.worktreeId))),
      disabled: resumeActions.newTab.disabled
    }
  }
}
