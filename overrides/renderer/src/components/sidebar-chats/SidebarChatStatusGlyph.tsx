import React from 'react'
import { useTranslate } from '@/i18n/use-translate'
import type { Translate } from '@/i18n/use-translate'
import { cn } from '@/lib/class-names'
import {
  inboxStatusOf,
  type InboxStatus,
  type ThreadInboxState
} from '@/components/sidebar-chats/sidebar-chat-rows'
import {
  ApprovalStatusIcon,
  DoneStatusIcon,
  FailedStatusIcon,
  InputStatusIcon,
  RunningStatusIcon
} from '@/components/sidebar-chats/sidebar-chat-icons'
import '@/i18n/ja-overrides-catalog'

type StatusIconComponent = (props: Readonly<{ className?: string }>) => React.JSX.Element

export const INBOX_STATUS_PRESENTATION: Readonly<
  Record<
    InboxStatus,
    Readonly<{
      Icon: StatusIconComponent
      colorClass: string
      motionClass: string
      labelKey: string
      label: string
      emphasized: boolean
    }>
  >
> = {
  approval: {
    Icon: ApprovalStatusIcon,
    colorClass: 'text-(--chat-state-approval)',
    motionClass: '',
    labelKey: 'overrides.sidebarChats.awaitingApproval',
    label: 'Needs approval',
    emphasized: true
  },
  question: {
    Icon: InputStatusIcon,
    colorClass: 'text-(--chat-state-question)',
    motionClass: '',
    labelKey: 'overrides.sidebarChats.awaitingAnswer',
    label: 'Needs answer',
    emphasized: true
  },
  failed: {
    Icon: FailedStatusIcon,
    colorClass: 'text-(--chat-state-failed)',
    motionClass: '',
    labelKey: 'overrides.sidebarChats.failed',
    label: 'Failed',
    emphasized: true
  },
  unread: {
    Icon: DoneStatusIcon,
    colorClass: 'text-(--chat-state-unread)',
    motionClass: '',
    labelKey: 'overrides.sidebarChats.unreadDone',
    label: 'Done (unread)',
    emphasized: true
  },
  running: {
    Icon: RunningStatusIcon,
    colorClass: 'text-muted-foreground',
    motionClass: 'animate-[spin_1.3s_steps(26,end)_infinite] motion-reduce:animate-none',
    labelKey: 'overrides.sidebarChats.running',
    label: 'Running',
    emphasized: false
  }
}

export function InboxStatusIcon({
  status,
  className
}: Readonly<{ status: InboxStatus; className?: string }>): React.JSX.Element {
  const t = useTranslate()
  const { Icon, colorClass, motionClass, labelKey, label } = INBOX_STATUS_PRESENTATION[status]
  return (
    <span role="img" aria-label={t(labelKey, label)} className={cn('flex shrink-0', className)}>
      <Icon className={cn('size-4', colorClass, motionClass)} />
    </span>
  )
}

export function statusLabel(state: ThreadInboxState, t: Translate): string {
  const status = inboxStatusOf(state)
  if (!status) {
    return ''
  }
  const { labelKey, label } = INBOX_STATUS_PRESENTATION[status]
  return t(labelKey, label)
}
