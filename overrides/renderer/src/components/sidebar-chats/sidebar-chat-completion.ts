import { toast } from 'sonner'
import type { SidebarChatRow } from '@/components/sidebar-chats/sidebar-chat-rows'
import type { SidebarChatMarks } from '@/components/sidebar-chats/sidebar-chat-marks'
import type { VisibleChat } from '@/components/sidebar-chats/sidebar-list-plan'
import { openSidebarChat } from '@/components/sidebar-chats/open-sidebar-chat'
import { openNewChat } from '@/components/sidebar-chats/open-project-new-chat'
import { publishedVisibleChatOrder } from '@/components/sidebar-chats/visible-chat-order'

type Translate = (key: string, fallback: string) => string

export function nextOpenChatAfter(
  order: readonly VisibleChat[],
  rowKey: string
): VisibleChat | null {
  const index = order.findIndex((chat) => chat.key === rowKey)
  const candidates = (chat: VisibleChat): boolean => chat.key !== rowKey && !chat.completed
  const after = order.slice(index + 1).find(candidates)
  return after ?? order.slice(0, Math.max(index, 0)).findLast(candidates) ?? null
}

export function completeSidebarChat(
  input: Readonly<{ row: SidebarChatRow; open: boolean; marks: SidebarChatMarks; t: Translate }>
): void {
  const { row, open, marks, t } = input
  const next = open ? nextOpenChatAfter(publishedVisibleChatOrder(), row.key) : null
  marks.markDone(row.key, row.lastActivityAt)
  if (!open) {
    return
  }
  if (!next || !openSidebarChat(next.address)) {
    void openNewChat()
  }
  toast(t('overrides.sidebarChats.markedDone', 'Marked as done'), {
    action: {
      label: t('overrides.sidebarChats.undo', 'Undo'),
      onClick: () => {
        marks.restore(row.key)
        openSidebarChat(row.address)
      }
    }
  })
}
