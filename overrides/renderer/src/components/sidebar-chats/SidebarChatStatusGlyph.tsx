import React from 'react'
import { useTranslate } from '@/i18n/use-translate'
import type { ThreadInboxState } from '@/components/sidebar-chats/sidebar-chat-rows'
import '@/i18n/ja-overrides-catalog'

const SPINNER_CANVAS = 15
const SPINNER_STROKE = 2
const SPINNER_RADIUS = (SPINNER_CANVAS - SPINNER_STROKE) / 2
const SPINNER_CIRCUMFERENCE = 2 * Math.PI * SPINNER_RADIUS
const SPINNER_ARC = (0.72 - 0.16) * SPINNER_CIRCUMFERENCE

export function SidebarRunningSpinner(): React.JSX.Element {
  const t = useTranslate()
  return (
    <svg
      role="img"
      aria-label={t('overrides.sidebarChats.running', 'Running')}
      viewBox={`0 0 ${SPINNER_CANVAS} ${SPINNER_CANVAS}`}
      fill="none"
      className="size-3 shrink-0 animate-[spin_0.9s_steps(18,end)_infinite] text-muted-foreground motion-reduce:animate-none"
    >
      <circle
        cx={SPINNER_CANVAS / 2}
        cy={SPINNER_CANVAS / 2}
        r={SPINNER_RADIUS}
        stroke="currentColor"
        strokeOpacity={0.22}
        strokeWidth={SPINNER_STROKE * 0.7}
      />
      <circle
        cx={SPINNER_CANVAS / 2}
        cy={SPINNER_CANVAS / 2}
        r={SPINNER_RADIUS}
        stroke="currentColor"
        strokeWidth={SPINNER_STROKE}
        strokeLinecap="round"
        strokeDasharray={`${SPINNER_ARC} ${SPINNER_CIRCUMFERENCE}`}
        strokeDashoffset={-0.16 * SPINNER_CIRCUMFERENCE}
      />
    </svg>
  )
}

export function SidebarAttentionLabel({
  reason
}: {
  reason: Extract<ThreadInboxState, { kind: 'attention' }>['reason']
}): React.JSX.Element {
  const t = useTranslate()
  return (
    <span className="shrink-0 text-[11px] font-medium text-status-warning">
      {reason === 'approval'
        ? t('overrides.sidebarChats.awaitingApproval', 'Needs approval')
        : t('overrides.sidebarChats.awaitingAnswer', 'Needs answer')}
    </span>
  )
}

export function SidebarChatStatusGlyph({
  state
}: {
  state: ThreadInboxState
}): React.JSX.Element | null {
  const t = useTranslate()
  switch (state.kind) {
    case 'attention':
      return <SidebarAttentionLabel reason={state.reason} />
    case 'running':
      return <SidebarRunningSpinner />
    case 'unread':
      return (
        <span
          role="img"
          aria-label={t('overrides.sidebarChats.unread', 'Unread')}
          className="mr-0.5 size-[7px] shrink-0 rounded-full bg-foreground/75"
        />
      )
    case 'idle':
      return null
  }
}
