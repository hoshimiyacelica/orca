import {
  latestStructuredAgentContextFacts as latestUpstreamContextFacts,
  selectStructuredAgentContextUsage as selectUpstreamContextUsage,
  type StructuredAgentContextUsage as UpstreamStructuredAgentContextUsage
} from '@upstream-shared/agent-session/conversation-context/structured-agent-session-context-usage'
import type {
  AgentSessionContextUsage,
  AgentSessionTurnTokens
} from '@shared/agent-session/conversation-context/agent-session-context-usage'
import {
  cacheHitRateFromContextFacts,
  type AgentSessionCacheHitRate
} from '@shared/agent-session/conversation-context/agent-session-cache-hit-rate'
import {
  isAgentSessionContextClear,
  latestAgentSessionContextClearSequence
} from '@shared/agent-session/conversation-context/agent-session-context-clear'
import type { AgentJournalRenderItem } from '@shared/agent-session/journal/agent-session-journal-types'
import type { AgentSessionOptionsResult } from '@shared/agent-session/options/protocol/agent-session-options-result'
import { readAgentJournalTurn } from '@shared/agent-session/lifecycle/records/agent-session-turn-record'

export * from '@upstream-shared/agent-session/conversation-context/structured-agent-session-context-usage'

export type StructuredAgentContextUsage = UpstreamStructuredAgentContextUsage & {
  cacheHitRate?: AgentSessionCacheHitRate
}

type ContextFactSource = Pick<AgentJournalRenderItem, 'sequence' | 'body'>

function latestTurnTokens(
  items: readonly ContextFactSource[],
  minimumSequence: number
): AgentSessionTurnTokens | undefined {
  const floor = items.reduce(
    (current, item) =>
      isAgentSessionContextClear(item.body) ? Math.max(current, item.sequence) : current,
    minimumSequence
  )
  let latest: { sequence: number; fact: AgentSessionTurnTokens } | null = null
  for (const item of items) {
    const facts: AgentSessionContextUsage | undefined = readAgentJournalTurn(
      item.body
    )?.contextUsage
    if (
      item.sequence > floor &&
      facts?.turnTokens &&
      (latest === null || item.sequence >= latest.sequence)
    ) {
      latest = { sequence: item.sequence, fact: facts.turnTokens }
    }
  }
  return latest?.fact
}

export function latestStructuredAgentContextFacts(
  items: Iterable<ContextFactSource>,
  minimumSequence = 0
): AgentSessionContextUsage {
  const rows = [...items]
  const turnTokens = latestTurnTokens(rows, minimumSequence)
  return {
    ...latestUpstreamContextFacts(rows, minimumSequence),
    ...(turnTokens ? { turnTokens } : {})
  }
}

function newer<T extends { capturedAt: number }>(
  persisted: T | undefined,
  live: T | undefined
): T | undefined {
  return live && (!persisted || live.capturedAt >= persisted.capturedAt) ? live : persisted
}

function currentContextFacts(
  items: readonly AgentJournalRenderItem[],
  wholeJournal: AgentSessionContextUsage | undefined,
  minimumSequence: number,
  live: AgentSessionContextUsage | null | undefined
): AgentSessionContextUsage {
  const clearedSequence = latestAgentSessionContextClearSequence(items)
  const loaded = latestStructuredAgentContextFacts(
    items,
    Math.max(minimumSequence, clearedSequence)
  )
  const fallback = clearedSequence > minimumSequence ? undefined : wholeJournal
  const persisted: AgentSessionContextUsage = { ...fallback, ...loaded }
  const used = newer(persisted.used, live?.used)
  const turnTokens = newer(persisted.turnTokens, live?.turnTokens)
  return { ...(used ? { used } : {}), ...(turnTokens ? { turnTokens } : {}) }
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
  const cacheHitRate = cacheHitRateFromContextFacts(
    currentContextFacts(items, wholeJournal, minimumSequence, live)
  )
  return cacheHitRate ? { ...summary, cacheHitRate } : summary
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
