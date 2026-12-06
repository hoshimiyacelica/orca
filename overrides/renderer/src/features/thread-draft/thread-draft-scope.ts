import type { ThreadDraftTarget } from '@/features/thread-draft/thread-draft-model'

export const THREAD_DRAFT_SCOPE_KEY = 'thread-draft'

export function threadDraftScopeKey(target: ThreadDraftTarget): string {
  return target.kind === 'workspace'
    ? `${THREAD_DRAFT_SCOPE_KEY}:${target.workspaceId}`
    : `${THREAD_DRAFT_SCOPE_KEY}:unselected`
}

export type ThreadDraftTextStore = Readonly<{
  read: (scopeKey: string) => string
  write: (scopeKey: string, text: string) => void
}>

export function moveThreadDraftText(
  from: ThreadDraftTarget,
  to: ThreadDraftTarget,
  store: ThreadDraftTextStore
): void {
  const fromKey = threadDraftScopeKey(from)
  const toKey = threadDraftScopeKey(to)
  if (fromKey === toKey) {
    return
  }
  const text = store.read(fromKey)
  if (text === '' || store.read(toKey) !== '') {
    return
  }
  store.write(toKey, text)
  store.write(fromKey, '')
}
