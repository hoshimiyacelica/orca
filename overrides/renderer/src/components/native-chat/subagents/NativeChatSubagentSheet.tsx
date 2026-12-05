import { useContext, useLayoutEffect, useRef } from 'react'
import { createPortal } from 'react-dom'
import { cn } from '@/lib/class-names'
import { NATIVE_CHAT_APPEARANCE_ROOT_CLASS } from '@/components/native-chat/appearance/native-chat-appearance-style'
import { useNativeChatStoreAppearanceStyle } from '@/components/native-chat/appearance/use-native-chat-store-appearance-style'
import {
  closeNativeChatSubagentOnEscape,
  NATIVE_CHAT_SUBAGENT_SHEET_ATTRIBUTE
} from '@/components/native-chat/subagents/native-chat-open-subagent'
import {
  NativeChatSubagentSheetHost,
  NativeChatUsesThreadDock
} from '@/components/native-chat/subagents/NativeChatSubagentSheetLayer'
import { NativeChatSubagentSheet as UpstreamNativeChatSubagentSheet } from '@upstream/components/native-chat/subagents/NativeChatSubagentSheet'

export function NativeChatSubagentSheet(
  props: React.ComponentProps<typeof UpstreamNativeChatSubagentSheet>
): React.JSX.Element | null {
  return useContext(NativeChatUsesThreadDock) ? (
    <NativeChatSubagentDockDetail {...props} />
  ) : (
    <UpstreamNativeChatSubagentSheet {...props} />
  )
}

function NativeChatSubagentDockDetail({
  paneKey,
  agentId,
  titleId,
  children
}: React.ComponentProps<typeof UpstreamNativeChatSubagentSheet>): React.JSX.Element | null {
  const element = useContext(NativeChatSubagentSheetHost)?.element ?? null
  const bodyRef = useRef<HTMLDivElement>(null)
  const appearance = useNativeChatStoreAppearanceStyle()
  useLayoutEffect(() => {
    const body = bodyRef.current
    const active = document.activeElement
    if (body && (active === null || active === document.body)) {
      body.focus({ preventScroll: true })
    }
  }, [agentId, element])
  if (!element) {
    return null
  }
  return createPortal(
    <div
      ref={bodyRef}
      {...{ [NATIVE_CHAT_SUBAGENT_SHEET_ATTRIBUTE]: '' }}
      data-native-chat-root="true"
      role="region"
      aria-labelledby={titleId}
      tabIndex={-1}
      onKeyDown={(event) => closeNativeChatSubagentOnEscape(event, paneKey)}
      style={appearance}
      data-native-chat-scheme={appearance.colorScheme}
      className={cn(
        NATIVE_CHAT_APPEARANCE_ROOT_CLASS,
        '@container/subagent-sheet flex h-full min-h-0 flex-col overflow-hidden bg-transparent outline-none [--chat-pane:var(--sidebar)] [--chat-sheet:var(--sidebar)]'
      )}
    >
      {children}
    </div>,
    element
  )
}
