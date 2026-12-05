import React from 'react'
import { cn } from '@/lib/class-names'
import type { PRState } from '@shared/github/pull-requests/pull-request-types'
import { PullRequestIcon } from '@/components/sidebar-chats/sidebar-chat-icons'
import { PR_STATE_PRESENTATION } from '@/components/sidebar-chats/sidebar-pull-request-states'

export function SidebarPullRequestMeta({
  state,
  number,
  className
}: Readonly<{ state: PRState; number: number; className?: string }>): React.JSX.Element {
  return (
    <span
      className={cn(
        'flex shrink-0 items-center gap-0.5',
        PR_STATE_PRESENTATION[state].colorClass,
        className
      )}
    >
      <PullRequestIcon className="size-3" />
      <span className="tabular-nums">{number}</span>
    </span>
  )
}
