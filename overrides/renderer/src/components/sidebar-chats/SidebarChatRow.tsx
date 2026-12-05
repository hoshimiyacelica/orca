import React from 'react'
import { cn } from '@/lib/class-names'
import { FOCUS_RING_CLASS } from '@/components/ui/flat-surface-classes'
import { FadingText } from '@/components/fading-text/FadingText'
import {
  inboxStatusOf,
  type SidebarChatRow as SidebarChatRowModel,
  type SidebarChatRowPullRequest
} from '@/components/sidebar-chats/sidebar-chat-rows'
import type { SidebarChatRowLines } from '@/components/sidebar-chats/sidebar-chat-row-lines'
import type { SidebarChatMarks } from '@/components/sidebar-chats/sidebar-chat-marks'
import { INBOX_STATUS_PRESENTATION } from '@/components/sidebar-chats/SidebarChatStatusGlyph'
import { AgentMark, BranchIcon, FolderIcon } from '@/components/sidebar-chats/sidebar-chat-icons'
import { SidebarPullRequestMeta } from '@/components/sidebar-chats/SidebarPullRequestMeta'
import { openSidebarChat } from '@/components/sidebar-chats/open-sidebar-chat'
import {
  activateOnKey,
  RowCorner,
  SubagentCount
} from '@/components/sidebar-chats/sidebar-chat-row-parts'

type SecondLine = NonNullable<SidebarChatRowLines['second']>

function MetaIcon({ children }: Readonly<{ children: React.ReactNode }>): React.JSX.Element {
  return <span className="flex w-3.5 shrink-0 justify-center">{children}</span>
}

function PullRequestMeta({
  pullRequest
}: Readonly<{ pullRequest: SidebarChatRowPullRequest | null }>): React.JSX.Element | null {
  return pullRequest ? (
    <SidebarPullRequestMeta state={pullRequest.state} number={pullRequest.number} />
  ) : null
}

function SecondLineContent({ second }: Readonly<{ second: SecondLine }>): React.JSX.Element {
  switch (second.lead) {
    case 'place':
      return (
        <>
          <span className="flex min-w-0 flex-1 items-center gap-1">
            <MetaIcon>
              <FolderIcon className="size-3" />
            </MetaIcon>
            <FadingText>{second.place}</FadingText>
          </span>
          <PullRequestMeta pullRequest={second.pullRequest} />
          {second.trail.branch ? (
            <span className="flex max-w-36 min-w-0 items-center gap-1 text-foreground-quaternary">
              <MetaIcon>
                <BranchIcon className="size-3" />
              </MetaIcon>
              <FadingText>{second.trail.branch}</FadingText>
            </span>
          ) : null}
          {second.trail.folderPath ? (
            <FadingText className="max-w-36 text-foreground-quaternary">
              {second.trail.folderPath}
            </FadingText>
          ) : null}
        </>
      )
    case 'branch':
    case 'folder':
      return (
        <>
          <span className="flex min-w-0 flex-1 items-center gap-1">
            <MetaIcon>
              {second.lead === 'branch' ? (
                <BranchIcon className="size-3" />
              ) : (
                <FolderIcon className="size-3" />
              )}
            </MetaIcon>
            <FadingText>{second.text}</FadingText>
          </span>
          <PullRequestMeta pullRequest={second.pullRequest} />
        </>
      )
    case 'none':
      return (
        <span className="flex flex-1 justify-end">
          <PullRequestMeta pullRequest={second.pullRequest} />
        </span>
      )
  }
}

export const SidebarChatRow = React.memo(function SidebarChatRow({
  row,
  lines,
  open,
  completed,
  jump,
  marks
}: Readonly<{
  row: SidebarChatRowModel
  lines: SidebarChatRowLines
  open: boolean
  completed: boolean
  jump: number | undefined
  marks: SidebarChatMarks
}>): React.JSX.Element {
  const openChat = (): void => {
    openSidebarChat(row.address)
  }
  const status = inboxStatusOf(row.state)
  const emphasized = open || (status !== null && INBOX_STATUS_PRESENTATION[status].emphasized)
  return (
    <div
      role="button"
      tabIndex={0}
      data-hc={row.key}
      data-sidebar-chat-row=""
      data-inbox-status={status ?? undefined}
      data-current={open ? 'true' : undefined}
      aria-current={open ? 'page' : undefined}
      className={cn(
        'group/row flex min-w-0 cursor-default rounded-[6px] select-none hover:bg-surface-hover active:bg-surface-pressed data-[current=true]:bg-surface-selected',
        FOCUS_RING_CLASS,
        lines.second ? 'flex-col gap-[5px] p-2' : 'h-8 items-center px-2'
      )}
      onClick={openChat}
      onKeyDown={(event) => activateOnKey(event, openChat)}
    >
      <span className="flex h-5 w-full min-w-0 items-center gap-1.5">
        {lines.agent ? (
          <AgentMark agent={row.agent} className={emphasized ? 'opacity-90' : 'opacity-50'} />
        ) : null}
        <FadingText
          className={cn(
            'flex-1 text-[13px] leading-[18px]',
            emphasized ? 'font-medium text-foreground' : 'text-muted-foreground'
          )}
        >
          {row.title}
        </FadingText>
        <SubagentCount count={row.runningSubagentCount} />
        <RowCorner row={row} open={open} completed={completed} jump={jump} marks={marks} />
      </span>
      {lines.second ? (
        <span className="flex h-4 w-full min-w-0 items-center gap-1.5 text-[12px] leading-4 text-foreground-tertiary">
          <SecondLineContent second={lines.second} />
        </span>
      ) : null}
    </div>
  )
})
