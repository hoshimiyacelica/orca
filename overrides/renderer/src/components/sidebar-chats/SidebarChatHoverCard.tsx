import React from 'react'
import { createPortal } from 'react-dom'
import { useTranslate } from '@/i18n/use-translate'
import type { ThreadInboxState } from '@/components/sidebar-chats/sidebar-chat-rows'
import {
  setSidebarChatHover,
  useSidebarChatHover
} from '@/components/sidebar-chats/sidebar-chat-hover'
import { relativeTimeLabel } from '@/components/sidebar-chats/sidebar-chat-time'
import { SidebarStatusIcon, statusLabel } from '@/components/sidebar-chats/SidebarChatStatusGlyph'
import {
  BotIcon,
  BranchIcon,
  FolderIcon,
  WorktreeIcon
} from '@/components/sidebar-chats/sidebar-chat-icons'
import '@/i18n/ja-overrides-catalog'

const CARD_GAP_PX = 4
const WINDOW_MARGIN_PX = 8

export type SidebarChatHoverEntry = Readonly<{
  title: string
  lastActivityAt: number
  state: ThreadInboxState
  project: string | null
  branch: string | null
  worktree: string | null
  childCount: number
}>

type CardPosition = Readonly<{ left: number; top: number }>

function MetaRow({
  icon,
  children
}: {
  icon: React.ReactNode
  children: React.ReactNode
}): React.JSX.Element {
  return (
    <div className="r meta">
      {icon}
      <span className="v">{children}</span>
    </div>
  )
}

export function SidebarChatHoverCard({
  lookup
}: {
  lookup: (key: string) => SidebarChatHoverEntry | null
}): React.JSX.Element | null {
  const t = useTranslate()
  const target = useSidebarChatHover()
  const entry = target ? lookup(target.key) : null
  const cardRef = React.useRef<HTMLDivElement>(null)
  const [position, setPosition] = React.useState<CardPosition | null>(null)

  React.useLayoutEffect(() => {
    const card = cardRef.current
    if (!target || !entry || !card) {
      setPosition(null)
      return
    }
    if (!target.element.isConnected) {
      setSidebarChatHover(null)
      return
    }
    const shell = target.element.closest('[data-sidebar-content-shell]') ?? target.element
    const sidebar = shell.getBoundingClientRect()
    const row = target.element.getBoundingClientRect()
    const size = card.getBoundingClientRect()
    const next = {
      left: Math.min(
        sidebar.right + CARD_GAP_PX,
        window.innerWidth - size.width - WINDOW_MARGIN_PX
      ),
      top: Math.max(
        WINDOW_MARGIN_PX,
        Math.min(row.top, window.innerHeight - size.height - WINDOW_MARGIN_PX)
      )
    }
    setPosition((previous) =>
      previous?.left === next.left && previous.top === next.top ? previous : next
    )
  }, [target, entry])

  if (!target || !entry) {
    return null
  }
  return createPortal(
    <div
      ref={cardRef}
      data-sidebar-chat-hover-card=""
      className="ob-hc"
      style={{
        left: position?.left ?? 0,
        top: position?.top ?? 0,
        visibility: position ? 'visible' : 'hidden'
      }}
    >
      <div className="c">
        <div className="r">
          <span className="tl">{entry.title}</span>
          <span className="tm">{relativeTimeLabel(entry.lastActivityAt, target.shownAt, t)}</span>
        </div>
        {entry.state.kind === 'idle' ? null : (
          <MetaRow icon={<SidebarStatusIcon state={entry.state} />}>
            {statusLabel(entry.state, t)}
          </MetaRow>
        )}
        {entry.project ? <MetaRow icon={<FolderIcon />}>{entry.project}</MetaRow> : null}
        {entry.branch ? <MetaRow icon={<BranchIcon />}>{entry.branch}</MetaRow> : null}
        {entry.worktree ? <MetaRow icon={<WorktreeIcon />}>{entry.worktree}</MetaRow> : null}
        {entry.childCount > 0 ? (
          <MetaRow icon={<BotIcon />}>
            {t('overrides.sidebarChats.childThreadsCount', 'Subagents: {{n}}', {
              n: entry.childCount
            })}
          </MetaRow>
        ) : null}
      </div>
    </div>,
    document.body
  )
}
