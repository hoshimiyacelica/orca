import {
  resolveAgentJournalTurnRowWrite as resolveUpstreamAgentJournalTurnRowWrite,
  type AgentJournalTurnRowTarget,
  type AgentJournalTurnRowWrite
} from '@upstream-main/native-chat/agent-session-timeline/agent-journal-turn-row-revision'
import type { JournalTimelineView } from '@main/native-chat/agent-session-journal/writing/journal-timeline-view'
import type {
  AgentSessionContextUsage,
  AgentSessionTurnTokens
} from '@shared/agent-session/conversation-context/agent-session-context-usage'
import { foldObservedTokens } from '@shared/agent-session/conversation-context/agent-session-turn-tokens'
import { agentJournalItemKey } from '@shared/agent-session/journal/agent-session-journal-item-key'
import type { AgentJournalItemBody } from '@shared/agent-session/journal/agent-session-journal-types'

export {
  agentJournalTurnRowReservedBytes,
  writeAgentJournalTurnRow,
  type AgentJournalTurnRowDelivery,
  type AgentJournalTurnRowTarget,
  type AgentJournalTurnRowWrite
} from '@upstream-main/native-chat/agent-session-timeline/agent-journal-turn-row-revision'

type TurnRowView = Pick<JournalTimelineView, 'itemBody' | 'newestTurn' | 'contextWindowHeld'>

function heldTurnTokens(
  view: TurnRowView,
  target: AgentJournalTurnRowTarget
): AgentSessionTurnTokens | undefined {
  const body: AgentJournalItemBody | null | undefined =
    'identity' in target
      ? view.itemBody(agentJournalItemKey(target.identity))
      : view.newestTurn()?.body
  const held: AgentSessionContextUsage | undefined =
    body?.kind === 'turn' ? body.contextUsage : undefined
  return held?.turnTokens
}

function withFoldedTokens(
  write: AgentJournalTurnRowWrite,
  held: AgentSessionTurnTokens | undefined
): AgentJournalTurnRowWrite {
  const supplied: AgentSessionContextUsage | undefined = write.contextUsage
  if (!supplied?.observedTokens) {
    return write
  }
  const { observedTokens, ...rest } = supplied
  const contextUsage: AgentSessionContextUsage = {
    ...rest,
    turnTokens: foldObservedTokens(held, observedTokens)
  }
  return { ...write, contextUsage }
}

export function resolveAgentJournalTurnRowWrite(
  view: TurnRowView,
  target: AgentJournalTurnRowTarget,
  write: AgentJournalTurnRowWrite,
  reservedBytes: number
): ReturnType<typeof resolveUpstreamAgentJournalTurnRowWrite> {
  const held = heldTurnTokens(view, target)
  const resolved = resolveUpstreamAgentJournalTurnRowWrite(
    view,
    target,
    withFoldedTokens(write, held),
    reservedBytes
  )
  const next: AgentSessionContextUsage | undefined = resolved?.body.contextUsage
  if (!resolved || !held || next?.turnTokens) {
    return resolved
  }
  const contextUsage: AgentSessionContextUsage = { ...next, turnTokens: held }
  return { ...resolved, body: { ...resolved.body, contextUsage } }
}
