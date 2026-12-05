import React from 'react'
import { cn } from '@/lib/class-names'
import { FOCUS_RING_CLASS } from '@/components/ui/flat-surface-classes'
import { useTranslate } from '@/i18n/use-translate'
import { inboxStatusOf, type SidebarChatRow } from '@/components/sidebar-chats/sidebar-chat-rows'
import type { SidebarChatMarks } from '@/components/sidebar-chats/sidebar-chat-marks'
import { InboxStatusIcon } from '@/components/sidebar-chats/SidebarChatStatusGlyph'
import { CheckCircleIcon, RestartIcon } from '@/components/sidebar-chats/sidebar-chat-icons'
import { completeSidebarChat } from '@/components/sidebar-chats/sidebar-chat-completion'
import '@/i18n/ja-overrides-catalog'

const CORNER_REVEAL_CLASS =
  'transition-opacity duration-150 ease-in-out group-hover/row:opacity-0 group-focus-within/row:opacity-0 [@media(hover:none)]:opacity-0'

export function activateOnKey(event: React.KeyboardEvent<HTMLElement>, activate: () => void): void {
  if (event.target === event.currentTarget && (event.key === 'Enter' || event.key === ' ')) {
    event.preventDefault()
    activate()
  }
}

export function SubagentCount({ count }: Readonly<{ count: number }>): React.JSX.Element | null {
  const t = useTranslate()
  if (count === 0) {
    return null
  }
  const label = t('overrides.sidebarChats.childThreadsCount', 'Subagents: {{n}}', { n: count })
  return (
    <span
      title={label}
      aria-label={label}
      className="flex h-4 shrink-0 items-center gap-1 rounded-full bg-muted-foreground/10 px-1 text-[11px] leading-none font-medium text-muted-foreground"
    >
      <span aria-hidden className="size-[5px] rounded-full bg-current" />
      <span className="tabular-nums">{count}</span>
    </span>
  )
}

export function RowCorner({
  row,
  open,
  completed,
  jump,
  marks
}: Readonly<{
  row: SidebarChatRow
  open: boolean
  completed: boolean
  jump: number | undefined
  marks: SidebarChatMarks
}>): React.JSX.Element {
  const t = useTranslate()
  const status = inboxStatusOf(row.state)
  const actionable = completed || (status !== 'running' && row.state.kind !== 'attention')
  const label = completed
    ? t('overrides.sidebarChats.backToInbox', 'Move back to inbox')
    : t('overrides.sidebarChats.markDone', 'Mark as done')
  if (jump !== undefined) {
    return (
      <span className="flex size-4 shrink-0 items-center justify-center text-[11px] leading-none tabular-nums text-foreground-tertiary">
        {jump}
      </span>
    )
  }
  return (
    <span className="relative flex size-4 shrink-0 items-center justify-center">
      {status ? (
        <InboxStatusIcon status={status} className={cn(actionable && CORNER_REVEAL_CLASS)} />
      ) : null}
      {actionable ? (
        <button
          type="button"
          data-sidebar-row-action=""
          title={label}
          aria-label={label}
          className={cn(
            'absolute -top-1.5 -left-1.5 grid size-7 place-items-center rounded-[4px] text-muted-foreground opacity-0 transition-opacity duration-150 ease-in-out group-hover/row:opacity-100 group-focus-within/row:opacity-100 hover:bg-surface-hover [@media(hover:none)]:opacity-100 hover:text-foreground',
            FOCUS_RING_CLASS
          )}
          onClick={(event) => {
            event.stopPropagation()
            if (completed) {
              marks.restore(row.key)
            } else {
              completeSidebarChat({ row, open, marks, t })
            }
          }}
          onKeyDown={(event) => event.stopPropagation()}
        >
          {completed ? <RestartIcon className="size-4" /> : <CheckCircleIcon className="size-4" />}
        </button>
      ) : null}
    </span>
  )
}
