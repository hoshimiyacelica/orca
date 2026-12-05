import { openSidebarChat } from '@/components/sidebar-chats/open-sidebar-chat'
import type { VisibleChat } from '@/components/sidebar-chats/sidebar-list-plan'

export const SIDEBAR_CHAT_JUMP_LIMIT = 9

let published: readonly VisibleChat[] | null = null

export function publishVisibleChatOrder(order: readonly VisibleChat[] | null): void {
  published = order
}

export function publishedVisibleChatOrder(): readonly VisibleChat[] {
  return published ?? []
}

export function jumpNumbersOf(order: readonly VisibleChat[]): ReadonlyMap<string, number> {
  return new Map(
    order.slice(0, SIDEBAR_CHAT_JUMP_LIMIT).map((chat, index) => [chat.key, index + 1])
  )
}

export function openVisibleChatAt(index: number): boolean {
  const chat = index >= 0 && index < SIDEBAR_CHAT_JUMP_LIMIT ? published?.[index] : undefined
  return chat ? openSidebarChat(chat.address) : false
}
