import { createContext, useContext, useEffect, useMemo } from 'react'
import {
  NativeChatSubagentSheetHost,
  NativeChatSubagentSheetLayer as UpstreamNativeChatSubagentSheetLayer,
  NativeChatSubagentSheetPromptSlot as UpstreamNativeChatSubagentSheetPromptSlot,
  type NativeChatSubagentSheetHostValue
} from '@upstream/components/native-chat/subagents/NativeChatSubagentSheetLayer'
import { releaseNativeChatSubagentInPlace } from '@/components/native-chat/subagents/native-chat-open-subagent'
import { useActiveChatDock } from '@/features/thread-workspace/active-chat-thread'
import { useThreadSubagentSlot } from '@/features/thread-workspace/thread-dock-store'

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
  return (
    <UpstreamNativeChatSubagentSheetLayer
      paneKey={paneKey}
      sessionKey={sessionKey}
      stop={stop}
      waiting={waiting}
    >
      <NativeChatSubagentDockHost paneKey={paneKey} stop={stop} waiting={waiting}>
        {children}
      </NativeChatSubagentDockHost>
    </UpstreamNativeChatSubagentSheetLayer>
  )
}

function NativeChatSubagentDockHost({
  paneKey,
  stop,
  waiting,
  children
}: Pick<NativeChatSubagentSheetHostValue, 'paneKey' | 'stop' | 'waiting'> & {
  children: React.ReactNode
}): React.JSX.Element {
  const inDock = useActiveChatDock(paneKey)
  const upstreamHost = useContext(NativeChatSubagentSheetHost)
  const slot = useThreadSubagentSlot()
  const element = slot?.paneKey === paneKey ? slot.element : null
  const dockHost = useMemo<NativeChatSubagentSheetHostValue>(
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
  useEffect(() => {
    if (inDock) {
      releaseNativeChatSubagentInPlace(paneKey)
    }
  }, [inDock, paneKey])
  return (
    <NativeChatUsesThreadDock value={inDock}>
      <NativeChatSubagentSheetHost value={inDock ? dockHost : upstreamHost}>
        {children}
      </NativeChatSubagentSheetHost>
    </NativeChatUsesThreadDock>
  )
}
