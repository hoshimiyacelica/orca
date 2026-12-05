import { useCallback, useContext, useEffect, useId, useMemo, useRef } from 'react'
import { NativeChatWaitingAgentMailRowsContext } from '@/components/native-chat/queue/NativeChatWaitingAgentMailActions'
import { slackPeopleOf } from '@shared/connectors/slack-mention-tokens'
import { NativeChatMessageList } from '@/components/native-chat/NativeChatMessageList'
import { NativeChatSideChatForkPointContext } from '@/components/native-chat/messages/actions/native-chat-fork-context'
import { NativeChatSlackPeopleContext } from '@/components/native-chat/native-chat-markdown-mentions'
import { focusNativeChatPromptCard } from '@/components/native-chat/prompts/use-native-chat-prompt-card-focus'
import { NativeChatToolRunWindowProvider } from '@/components/native-chat/tools/runs/native-chat-tool-run-window-context'
import {
  noteNativeChatSubagentParent,
  openNativeChatSubagent,
  takeNativeChatSubagentOpener,
  useNativeChatOpenSubagent,
  type NativeChatSubagentView
} from '@/components/native-chat/subagents/native-chat-open-subagent'
import { NativeChatSubagentSheet } from '@/components/native-chat/subagents/NativeChatSubagentSheet'
import { NativeChatInSubagentSheet } from '@/components/native-chat/subagents/native-chat-subagent-sheet-context'
import {
  NativeChatSubagentSheetHost,
  NativeChatUsesThreadDock
} from '@/components/native-chat/subagents/NativeChatSubagentSheetLayer'
import { NativeChatSubagentTranscripts as UpstreamNativeChatSubagentTranscripts } from '@upstream/components/native-chat/subagents/NativeChatSubagentTranscripts'

function returnFocusTarget(
  main: HTMLElement,
  agentId: string,
  opener: Element | 'prompt' | undefined
): HTMLElement | null {
  if (opener instanceof HTMLElement && opener.isConnected) {
    return opener
  }
  const id = CSS.escape(agentId)
  const root = main.closest('[data-native-chat-root]')
  return (
    main.querySelector<HTMLElement>(`[data-native-chat-subagent-entry="${id}"] button`) ??
    root?.querySelector<HTMLElement>(`[data-native-chat-agent-row="${id}"]`) ??
    root?.querySelector<HTMLElement>('[data-native-chat-prompt-editor]') ??
    null
  )
}

export function NativeChatSubagentTranscripts(
  props: React.ComponentProps<typeof UpstreamNativeChatSubagentTranscripts>
): React.JSX.Element {
  return useContext(NativeChatUsesThreadDock) ? (
    <NativeChatDockTranscripts {...props} />
  ) : (
    <UpstreamNativeChatSubagentTranscripts {...props} />
  )
}

function NativeChatDockTranscripts({
  paneKey,
  find,
  ...props
}: React.ComponentProps<typeof UpstreamNativeChatSubagentTranscripts>): React.JSX.Element {
  const host = useContext(NativeChatSubagentSheetHost)
  const stop = host?.stop
  const waiting =
    host?.waiting !== undefined ? host.waiting : props.awaitingInput ? null : undefined
  const openId = useNativeChatOpenSubagent(paneKey)?.agentId ?? null
  const open = useCallback(
    (agentId: string | null) => openNativeChatSubagent(paneKey, agentId),
    [paneKey]
  )
  const main = useMemo<NativeChatSubagentView>(() => ({ agentId: null, open }), [open])
  const titleId = useId()
  const mainRef = useRef<HTMLDivElement>(null)
  const showWaiting = useCallback(() => {
    const root = mainRef.current?.closest('[data-native-chat-root]')
    if (root) {
      focusNativeChatPromptCard(root, null)
    }
  }, [])
  const shown = useMemo<NativeChatSubagentView | null>(
    () =>
      openId === null
        ? null
        : {
            agentId: openId,
            open,
            noteParent: (parentId) => noteNativeChatSubagentParent(paneKey, openId, parentId),
            sheet: { titleId, stop, waiting, showWaiting }
          },
    [open, openId, paneKey, showWaiting, stop, titleId, waiting]
  )
  const isVisible = props.isVisible ?? true
  const slackPeople = useMemo(() => slackPeopleOf(props.session.messages), [props.session.messages])
  const previousOpenRef = useRef<{ paneKey: string; openId: string | null }>({
    paneKey,
    openId: null
  })
  useEffect(() => {
    const previous = previousOpenRef.current
    previousOpenRef.current = { paneKey, openId }
    if (previous.paneKey !== paneKey || previous.openId === null || openId !== null) {
      return undefined
    }
    const previousId = previous.openId
    const opener = takeNativeChatSubagentOpener(paneKey)
    const frame = requestAnimationFrame(() => {
      const mainElement = mainRef.current
      const active = document.activeElement
      if (!mainElement || (active !== null && active !== document.body)) {
        return
      }
      const root = mainElement.closest('[data-native-chat-root]')
      if (opener === 'prompt' && root && focusNativeChatPromptCard(root, null)) {
        return
      }
      returnFocusTarget(mainElement, previousId, opener)?.focus({ preventScroll: true })
    })
    return () => cancelAnimationFrame(frame)
  }, [openId, paneKey])
  return (
    <NativeChatToolRunWindowProvider isVisible={isVisible} find={find}>
      <div ref={mainRef} className="relative flex min-h-0 flex-1 flex-col">
        <NativeChatSlackPeopleContext value={slackPeople}>
          <NativeChatMessageList {...props} subagentView={main} />
        </NativeChatSlackPeopleContext>
      </div>
      {shown && openId !== null ? (
        <NativeChatSubagentSheet
          paneKey={paneKey}
          agentId={openId}
          titleId={titleId}
          onClose={() => open(null)}
        >
          <NativeChatSideChatForkPointContext value={undefined}>
            <NativeChatInSubagentSheet value>
              <NativeChatWaitingAgentMailRowsContext value={null}>
                <NativeChatMessageList
                  key={openId}
                  session={props.session}
                  journalItems={props.journalItems}
                  journalSubmissions={props.journalSubmissions}
                  journalLatestTurn={props.journalLatestTurn}
                  subagentRoster={props.subagentRoster}
                  subagentView={shown}
                  isVisible={isVisible}
                  isWorking={false}
                  expandSignal={props.expandSignal}
                  structuredAttachments={props.structuredAttachments}
                  runtimeContext={props.runtimeContext}
                />
              </NativeChatWaitingAgentMailRowsContext>
            </NativeChatInSubagentSheet>
          </NativeChatSideChatForkPointContext>
        </NativeChatSubagentSheet>
      ) : null}
    </NativeChatToolRunWindowProvider>
  )
}
