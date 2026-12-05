import {
  resolveAgentJournalTurnRowWrite as resolveUpstreamAgentJournalTurnRowWrite,
  type AgentJournalTurnRowTarget,
  type AgentJournalTurnRowWrite
} from '@upstream-main/native-chat/agent-session-timeline/agent-journal-turn-row-revision'
import type { JournalTimelineView } from '@main/native-chat/agent-session-journal/writing/journal-timeline-view'
import type { AgentSessionContextUsage } from '@shared/agent-session/conversation-context/agent-session-context-usage'
import { cacheTokensAfter } from '@shared/agent-session/conversation-context/agent-session-cache-hit-rate'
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

function heldContextUsage(
  view: TurnRowView,
  target: AgentJournalTurnRowTarget
): AgentSessionContextUsage | undefined {
  const body: AgentJournalItemBody | null | undefined =
    'identity' in target
      ? view.itemBody(agentJournalItemKey(target.identity))
      : view.newestTurn()?.body
  return body?.kind === 'turn' ? body.contextUsage : undefined
}

export function resolveAgentJournalTurnRowWrite(
  view: TurnRowView,
  target: AgentJournalTurnRowTarget,
  write: AgentJournalTurnRowWrite,
  reservedBytes: number
): ReturnType<typeof resolveUpstreamAgentJournalTurnRowWrite> {
  const resolved = resolveUpstreamAgentJournalTurnRowWrite(view, target, write, reservedBytes)
  const next: AgentSessionContextUsage | undefined = resolved?.body.contextUsage
  if (!resolved || !next) {
    return resolved
  }
  const cacheTokens = cacheTokensAfter(heldContextUsage(view, target)?.cacheTokens, next)
  if (!cacheTokens) {
    return resolved
  }
  const contextUsage: AgentSessionContextUsage = { ...next, cacheTokens }
  return { ...resolved, body: { ...resolved.body, contextUsage } }
}
