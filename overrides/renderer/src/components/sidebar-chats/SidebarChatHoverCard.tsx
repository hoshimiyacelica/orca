import React from 'react'
import { createPortal } from 'react-dom'
import { cn } from '@/lib/class-names'
import { FLOATING_SURFACE_CLASS } from '@/components/ui/flat-surface-classes'
import { useTranslate } from '@/i18n/use-translate'
import {
  inboxStatusOf,
  type SidebarChatRowPlace,
  type SidebarChatRowPullRequest,
  type ThreadInboxState
} from '@/components/sidebar-chats/sidebar-chat-rows'
import {
  setSidebarChatHover,
  useSidebarChatHover
} from '@/components/sidebar-chats/sidebar-chat-hover'
import { relativeTimeLabel } from '@/components/sidebar-chats/sidebar-chat-time'
import { InboxStatusIcon, statusLabel } from '@/components/sidebar-chats/SidebarChatStatusGlyph'
import {
  BotIcon,
  BranchIcon,
  ClockIcon,
  FolderIcon,
  WorktreeIcon
} from '@/components/sidebar-chats/sidebar-chat-icons'
import { SidebarPullRequestMeta } from '@/components/sidebar-chats/SidebarPullRequestMeta'
import { PR_STATE_PRESENTATION } from '@/components/sidebar-chats/sidebar-pull-request-states'
import '@/i18n/ja-overrides-catalog'

const CARD_GAP_PX = 4
const WINDOW_MARGIN_PX = 8
const SHOW_DELAY_MS = 350

export type SidebarChatHoverEntry = Readonly<{
  title: string
  reply: string | null
  lastActivityAt: number
  state: ThreadInboxState
  place: SidebarChatRowPlace
  pullRequest: SidebarChatRowPullRequest | null
  worktree: string | null
  runningSubagentCount: number
}>

type CardPosition = Readonly<{ left: number; top: number }>

function MetaRow({
  icon,
  children
}: Readonly<{ icon: React.ReactNode; children: React.ReactNode }>): React.JSX.Element {
  return (
    <div className="flex min-w-0 items-center gap-1.5 text-[11px] leading-[14px] text-muted-foreground">
      <span className="flex size-3 shrink-0 items-center justify-center text-foreground-tertiary">
        {icon}
      </span>
      <span className="min-w-0 truncate">{children}</span>
    </div>
  )
}

function useShownAfterDelay(key: string | null): boolean {
  const [shownKey, setShownKey] = React.useState<string | null>(null)
  React.useEffect(() => {
    setShownKey(null)
    if (key === null) {
      return undefined
    }
    const timer = window.setTimeout(() => setShownKey(key), SHOW_DELAY_MS)
    return () => window.clearTimeout(timer)
  }, [key])
  return key !== null && shownKey === key
}

export function SidebarChatHoverCard({
  lookup
}: Readonly<{
  lookup: (key: string) => SidebarChatHoverEntry | null
}>): React.JSX.Element | null {
  const t = useTranslate()
  const target = useSidebarChatHover()
  const shown = useShownAfterDelay(target?.key ?? null)
  const entry = target && shown ? lookup(target.key) : null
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
  const status = inboxStatusOf(entry.state)
  const placeText = [entry.place.projectName, entry.place.hostName]
    .filter((part): part is string => part !== null)
    .join(' · ')
  return createPortal(
    <div
      ref={cardRef}
      data-sidebar-chat-hover-card=""
      className={cn(
        FLOATING_SURFACE_CLASS,
        'pointer-events-none fixed z-50 flex w-[284px] flex-col gap-2 rounded-[8px] p-3'
      )}
      style={{
        left: position?.left ?? 0,
        top: position?.top ?? 0,
        visibility: position ? 'visible' : 'hidden'
      }}
    >
      <div className="line-clamp-3 text-[13px] leading-[18px] font-medium text-foreground">
        {entry.title}
      </div>
      {entry.reply ? (
        <div className="line-clamp-3 text-[12px] leading-4 text-muted-foreground">
          {entry.reply}
        </div>
      ) : null}
      <div className="flex flex-col gap-1">
        <MetaRow icon={<ClockIcon className="size-3" />}>
          {relativeTimeLabel(entry.lastActivityAt, target.shownAt, t)}
        </MetaRow>
        {status ? (
          <MetaRow icon={<InboxStatusIcon status={status} className="[&_svg]:size-3" />}>
            {statusLabel(entry.state, t)}
          </MetaRow>
        ) : null}
        {placeText ? <MetaRow icon={<FolderIcon className="size-3" />}>{placeText}</MetaRow> : null}
        {entry.place.folderPath ? (
          <MetaRow icon={<FolderIcon className="size-3" />}>{entry.place.folderPath}</MetaRow>
        ) : null}
        {entry.place.branch ? (
          <MetaRow icon={<BranchIcon className="size-3" />}>{entry.place.branch}</MetaRow>
        ) : null}
        {entry.worktree ? (
          <MetaRow icon={<WorktreeIcon className="size-3" />}>{entry.worktree}</MetaRow>
        ) : null}
        {entry.pullRequest ? (
          <div className="flex items-center gap-1.5 text-[11px] leading-[14px]">
            <SidebarPullRequestMeta
              state={entry.pullRequest.state}
              number={entry.pullRequest.number}
              className="[&_svg]:size-3"
            />
            <span className="text-muted-foreground">
              {t(
                PR_STATE_PRESENTATION[entry.pullRequest.state].labelKey,
                PR_STATE_PRESENTATION[entry.pullRequest.state].label
              )}
            </span>
          </div>
        ) : null}
        {entry.runningSubagentCount > 0 ? (
          <MetaRow icon={<BotIcon className="size-3" />}>
            {t('overrides.sidebarChats.childThreadsCount', 'Subagents: {{n}}', {
              n: entry.runningSubagentCount
            })}
          </MetaRow>
        ) : null}
      </div>
    </div>,
    document.body
  )
}
