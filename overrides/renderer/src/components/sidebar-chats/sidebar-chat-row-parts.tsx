import React from 'react'
import { cn } from '@/lib/class-names'
import { useTranslate } from '@/i18n/use-translate'
import type { SidebarChatRow } from '@/components/sidebar-chats/sidebar-chat-rows'
import type { SidebarChatMarks } from '@/components/sidebar-chats/sidebar-chat-marks'
import {
  CheckCircleIcon,
  ChevronIcon,
  PinIcon,
  RestartIcon
} from '@/components/sidebar-chats/sidebar-chat-icons'
import '@/i18n/ja-overrides-catalog'

export function activateOnKey(event: React.KeyboardEvent<HTMLElement>, activate: () => void): void {
  if (event.target === event.currentTarget && (event.key === 'Enter' || event.key === ' ')) {
    event.preventDefault()
    activate()
  }
}

export function isEmphasized(row: Pick<SidebarChatRow, 'state'>): boolean {
  return row.state.kind === 'attention' || row.state.kind === 'unread'
}

export function JumpBadge({ number }: { number: number | undefined }): React.JSX.Element | null {
  return number === undefined ? null : <kbd className="kbd">Ctrl+{number}</kbd>
}

export function RowActions({
  row,
  settled,
  marks
}: {
  row: SidebarChatRow
  settled: boolean
  marks: SidebarChatMarks
}): React.JSX.Element {
  const t = useTranslate()
  const pinned = marks.pinned.has(row.key)
  const primaryLabel = settled
    ? t('overrides.sidebarChats.backToInbox', 'Move back to inbox')
    : t('overrides.sidebarChats.markDone', 'Mark as done')
  const pinLabel = pinned
    ? t('overrides.sidebarChats.unpin', 'Unpin')
    : t('overrides.sidebarChats.pin', 'Pin')
  return (
    <span className="hact">
      <button
        type="button"
        className="ib"
        title={primaryLabel}
        aria-label={primaryLabel}
        onClick={(event) => {
          event.stopPropagation()
          if (settled) {
            marks.restore(row.key)
          } else {
            marks.markDone(row.key, row.lastActivityAt)
          }
        }}
      >
        {settled ? <RestartIcon /> : <CheckCircleIcon />}
      </button>
      <button
        type="button"
        className="ib"
        title={pinLabel}
        aria-label={pinLabel}
        aria-pressed={pinned}
        onClick={(event) => {
          event.stopPropagation()
          marks.togglePin(row.key)
        }}
      >
        <PinIcon />
      </button>
    </span>
  )
}

export function ChildrenChip({
  count,
  open,
  onToggle,
  style
}: {
  count: number
  open: boolean
  onToggle: () => void
  style: React.CSSProperties
}): React.JSX.Element {
  const t = useTranslate()
  const label = t('overrides.sidebarChats.childThreads', 'Subagents: {{n}}', { n: count })
  return (
    <button
      type="button"
      data-sidebar-children-chip=""
      className={cn('chip', !open && 'closed')}
      style={style}
      title={label}
      aria-label={label}
      aria-expanded={open}
      onClick={(event) => {
        event.stopPropagation()
        onToggle()
      }}
    >
      <span className="n">{count}</span>
      <span className="cv">
        <ChevronIcon />
      </span>
    </button>
  )
}
