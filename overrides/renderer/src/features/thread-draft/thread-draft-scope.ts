import type { ThreadDraftTarget } from '@/features/thread-draft/thread-draft-model'

export const THREAD_DRAFT_SCOPE_KEY = 'thread-draft'

export function threadDraftScopeKey(target: ThreadDraftTarget): string {
  return target.kind === 'workspace'
    ? `${THREAD_DRAFT_SCOPE_KEY}:${target.workspaceId}`
    : `${THREAD_DRAFT_SCOPE_KEY}:unselected`
}
