import React from 'react'
import { cn } from '@/lib/class-names'
import type { SidebarChatRow as SidebarChatRowModel } from '@/components/sidebar-chats/sidebar-chat-rows'
import { SidebarChatStatusGlyph } from '@/components/sidebar-chats/SidebarChatStatusGlyph'
import { openSidebarChat } from '@/components/sidebar-chats/open-sidebar-chat'
import {
  SIDEBAR_CHAT_FLAT_ROW_INDENT_CLASS,
  SIDEBAR_CHAT_ROW_HEIGHT_CLASS,
  SIDEBAR_CHAT_ROW_INDENT_CLASS,
  SIDEBAR_ROW_SURFACE_CLASS
} from '@/components/sidebar-chats/sidebar-chat-row-styles'

export const SidebarChatRow = React.memo(function SidebarChatRow({
  row,
  open,
  nested
}: {
  row: SidebarChatRowModel
  open: boolean
  nested: boolean
}): React.JSX.Element {
  return (
    <button
      type="button"
      data-sidebar-chat-row=""
      aria-current={open ? 'page' : undefined}
      onClick={() => openSidebarChat(row.address)}
      className={cn(
        'flex w-full min-w-0 items-center gap-2 pr-2 text-left text-[13px] text-worktree-sidebar-foreground/85',
        SIDEBAR_CHAT_ROW_HEIGHT_CLASS,
        nested ? SIDEBAR_CHAT_ROW_INDENT_CLASS : SIDEBAR_CHAT_FLAT_ROW_INDENT_CLASS,
        SIDEBAR_ROW_SURFACE_CLASS,
        open && 'bg-worktree-sidebar-accent text-foreground'
      )}
    >
      <span className="min-w-0 flex-1 truncate">{row.title}</span>
      <SidebarChatStatusGlyph state={row.state} />
    </button>
  )
})
