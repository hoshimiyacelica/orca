import type { ThreadDraftTarget } from '@/features/thread-draft/thread-draft-model'
import type { NativeChatComposerDraft } from '@/components/native-chat/drafts/native-chat-composer-draft-storage'

export const THREAD_DRAFT_SCOPE_KEY = 'thread-draft'

export function threadDraftScopeKey(target: ThreadDraftTarget): string {
  return target.kind === 'workspace'
    ? `${THREAD_DRAFT_SCOPE_KEY}:${target.workspaceId}`
    : `${THREAD_DRAFT_SCOPE_KEY}:unselected`
}

export type ThreadDraftContent = Pick<
  NativeChatComposerDraft,
  'text' | 'document' | 'pastedTextFiles'
>

export type ThreadDraftContentStore = Readonly<{
  read: (scopeKey: string) => ThreadDraftContent
  write: (scopeKey: string, content: ThreadDraftContent) => void
  clear: (scopeKey: string) => void
}>

export function moveThreadDraftContent(
  from: ThreadDraftTarget,
  to: ThreadDraftTarget,
  store: ThreadDraftContentStore
): void {
  const fromKey = threadDraftScopeKey(from)
  const toKey = threadDraftScopeKey(to)
  if (fromKey === toKey) {
    return
  }
  const content = store.read(fromKey)
  if (content.text === '' || store.read(toKey).text !== '') {
    return
  }
  store.write(toKey, content)
  store.clear(fromKey)
}
