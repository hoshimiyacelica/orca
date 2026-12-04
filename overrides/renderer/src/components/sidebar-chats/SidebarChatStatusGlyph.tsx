import React from 'react'
import { useTranslate } from '@/i18n/use-translate'
import type { Translate } from '@/i18n/use-translate'
import type { ThreadInboxState } from '@/components/sidebar-chats/sidebar-chat-rows'
import {
  ApprovalStatusIcon,
  DoneStatusIcon,
  InputStatusIcon
} from '@/components/sidebar-chats/sidebar-chat-icons'
import { WaveSpinner } from '@/components/sidebar-chats/sidebar-chat-spinners'
import '@/i18n/ja-overrides-catalog'

export function attentionLabel(
  reason: Extract<ThreadInboxState, { kind: 'attention' }>['reason'],
  t: Translate
): string {
  return reason === 'approval'
    ? t('overrides.sidebarChats.awaitingApproval', 'Needs approval')
    : t('overrides.sidebarChats.awaitingAnswer', 'Needs answer')
}

export function SidebarStatusIcon({
  state
}: {
  state: ThreadInboxState
}): React.JSX.Element | null {
  switch (state.kind) {
    case 'attention':
      return state.reason === 'approval' ? (
        <span className="i-appr">
          <ApprovalStatusIcon />
        </span>
      ) : (
        <span className="i-input">
          <InputStatusIcon />
        </span>
      )
    case 'unread':
      return (
        <span className="i-done">
          <DoneStatusIcon />
        </span>
      )
    case 'running':
      return <WaveSpinner />
    case 'idle':
      return null
  }
}

export function SidebarChatStatusGlyph({
  state
}: {
  state: ThreadInboxState
}): React.JSX.Element | null {
  const t = useTranslate()
  if (state.kind === 'idle') {
    return null
  }
  return (
    <>
      {state.kind === 'attention' ? (
        <span className="appr">{attentionLabel(state.reason, t)}</span>
      ) : null}
      <span className="st" role="img" aria-label={statusLabel(state, t)}>
        <SidebarStatusIcon state={state} />
      </span>
    </>
  )
}

export function statusLabel(state: ThreadInboxState, t: Translate): string {
  switch (state.kind) {
    case 'attention':
      return attentionLabel(state.reason, t)
    case 'unread':
      return t('overrides.sidebarChats.unreadDone', 'Done (unread)')
    case 'running':
      return t('overrides.sidebarChats.running', 'Running')
    case 'idle':
      return ''
  }
}
