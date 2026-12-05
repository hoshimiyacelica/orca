import {
  latestStructuredAgentContextFacts,
  selectStructuredAgentContextUsage as selectUpstreamContextUsage,
  type StructuredAgentContextUsage as UpstreamStructuredAgentContextUsage
} from '@upstream-shared/agent-session/conversation-context/structured-agent-session-context-usage'
import type { AgentSessionContextUsage } from '@shared/agent-session/conversation-context/agent-session-context-usage'
import {
  sessionTokenTotals,
  type AgentSessionTokenTotals
} from '@shared/agent-session/conversation-context/agent-session-turn-tokens'
import type { AgentJournalRenderItem } from '@shared/agent-session/journal/agent-session-journal-types'
import type { AgentSessionOptionsResult } from '@shared/agent-session/options/protocol/agent-session-options-result'

export { latestStructuredAgentContextFacts }

export type StructuredAgentContextUsage = UpstreamStructuredAgentContextUsage & {
  sessionTokens?: AgentSessionTokenTotals
}

export function selectStructuredAgentContextUsage(
  items: readonly AgentJournalRenderItem[],
  wholeJournal?: AgentSessionContextUsage,
  minimumSequence = 0,
  live?: AgentSessionContextUsage | null
): StructuredAgentContextUsage | null {
  const summary = selectUpstreamContextUsage(items, wholeJournal, minimumSequence, live)
  if (!summary) {
    return null
  }
  const sessionTokens = sessionTokenTotals(items)
  return sessionTokens ? { ...summary, sessionTokens } : summary
}

export function selectStructuredAgentSessionContextUsage(
  journalItems: readonly AgentJournalRenderItem[],
  support: AgentSessionOptionsResult['contextUsage'],
  journalEpoch?: string | null,
  live?: AgentSessionContextUsage | null
): StructuredAgentContextUsage | null {
  return selectStructuredAgentContextUsage(
    journalItems,
    support?.current,
    support?.contextFloor && (!journalEpoch || support.contextFloor.epoch === journalEpoch)
      ? support.contextFloor.sequence
      : 0,
    live
  )
}
