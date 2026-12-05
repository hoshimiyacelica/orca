import { createContext, useContext, useEffect, useMemo, useRef } from 'react'
import {
  NativeChatSubagentSheetHost,
  NativeChatSubagentSheetLayer as UpstreamNativeChatSubagentSheetLayer,
  NativeChatSubagentSheetPromptSlot as UpstreamNativeChatSubagentSheetPromptSlot,
  type NativeChatSubagentSheetHostValue
} from '@upstream/components/native-chat/subagents/NativeChatSubagentSheetLayer'
import { chatPaneKeySessionId } from '@shared/agent-session/view/chat-pane-address'
import { useActiveChatDock } from '@/features/thread-workspace/active-chat-thread'
import {
  selectThreadSubagent,
  useThreadSubagentSlot
} from '@/features/thread-workspace/thread-dock-store'

export { NativeChatSubagentSheetHost, type NativeChatSubagentSheetHostValue }

export const NativeChatUsesThreadDock = createContext(false)

function ignoreShown(): void {}

function ignorePromptSlot(): void {}

export function NativeChatSubagentSheetPromptSlot({
  agentId,
  children
}: {
  agentId: string | undefined
  children: React.ReactNode
}): React.ReactNode {
  return useContext(NativeChatUsesThreadDock) ? (
    children
  ) : (
    <UpstreamNativeChatSubagentSheetPromptSlot agentId={agentId}>
      {children}
    </UpstreamNativeChatSubagentSheetPromptSlot>
  )
}

export function NativeChatSubagentSheetLayer({
  paneKey,
  sessionKey,
  stop,
  waiting,
  children
}: Pick<NativeChatSubagentSheetHostValue, 'paneKey' | 'stop' | 'waiting'> & {
  sessionKey: string | null
  children: React.ReactNode
}): React.JSX.Element {
  const inDock = useActiveChatDock(paneKey)
  const slot = useThreadSubagentSlot()
  const element = slot?.paneKey === paneKey ? slot.element : null
  const host = useMemo<NativeChatSubagentSheetHostValue>(
    () => ({
      paneKey,
      element,
      setShown: ignoreShown,
      promptSlot: null,
      setPromptSlot: ignorePromptSlot,
      stop,
      waiting
    }),
    [element, paneKey, stop, waiting]
  )
  const sessionRef = useRef({ paneKey, sessionKey })
  useEffect(() => {
    const previous = sessionRef.current
    if (previous.paneKey !== paneKey) {
      sessionRef.current = { paneKey, sessionKey }
      return
    }
    if (sessionKey === null || previous.sessionKey === sessionKey) {
      return
    }
    if (previous.sessionKey !== null && chatPaneKeySessionId(paneKey) !== null) {
      selectThreadSubagent(paneKey, null)
    }
    sessionRef.current = { paneKey, sessionKey }
  }, [paneKey, sessionKey])
  if (!inDock) {
    return (
      <UpstreamNativeChatSubagentSheetLayer
        paneKey={paneKey}
        sessionKey={sessionKey}
        stop={stop}
        waiting={waiting}
      >
        {children}
      </UpstreamNativeChatSubagentSheetLayer>
    )
  }
  return (
    <NativeChatUsesThreadDock value>
      <NativeChatSubagentSheetHost value={host}>{children}</NativeChatSubagentSheetHost>
    </NativeChatUsesThreadDock>
  )
}
