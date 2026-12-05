import {
  latestStructuredAgentContextFacts as latestUpstreamContextFacts,
  selectStructuredAgentContextUsage as selectUpstreamContextUsage,
  type StructuredAgentContextUsage as UpstreamStructuredAgentContextUsage
} from '@upstream-shared/agent-session/conversation-context/structured-agent-session-context-usage'
import type {
  AgentSessionCacheTokens,
  AgentSessionContextUsage
} from '@shared/agent-session/conversation-context/agent-session-context-usage'
import {
  cacheHitRateFromCacheTokens,
  cacheTokensAfter,
  type AgentSessionCacheHitRate
} from '@shared/agent-session/conversation-context/agent-session-cache-hit-rate'
import {
  isAgentSessionContextClear,
  latestAgentSessionContextClearSequence
} from '@shared/agent-session/conversation-context/agent-session-context-clear'
import type { AgentJournalRenderItem } from '@shared/agent-session/journal/agent-session-journal-types'
import type { AgentSessionOptionsResult } from '@shared/agent-session/options/protocol/agent-session-options-result'
import { readAgentJournalTurn } from '@shared/agent-session/lifecycle/records/agent-session-turn-record'

export type StructuredAgentContextUsage = UpstreamStructuredAgentContextUsage & {
  cacheHitRate?: AgentSessionCacheHitRate
}

type ContextFactSource = Pick<AgentJournalRenderItem, 'sequence' | 'body'>

function latestCacheTokens(
  items: readonly ContextFactSource[],
  minimumSequence: number
): AgentSessionCacheTokens | undefined {
  const floor = items.reduce(
    (current, item) =>
      isAgentSessionContextClear(item.body) ? Math.max(current, item.sequence) : current,
    minimumSequence
  )
  let latest: { sequence: number; fact: AgentSessionCacheTokens } | null = null
  for (const item of items) {
    const facts: AgentSessionContextUsage | undefined = readAgentJournalTurn(
      item.body
    )?.contextUsage
    if (
      item.sequence > floor &&
      facts?.cacheTokens &&
      (latest === null || item.sequence >= latest.sequence)
    ) {
      latest = { sequence: item.sequence, fact: facts.cacheTokens }
    }
  }
  return latest?.fact
}

export function latestStructuredAgentContextFacts(
  items: Iterable<ContextFactSource>,
  minimumSequence = 0
): AgentSessionContextUsage {
  const rows = [...items]
  const cacheTokens = latestCacheTokens(rows, minimumSequence)
  return {
    ...latestUpstreamContextFacts(rows, minimumSequence),
    ...(cacheTokens ? { cacheTokens } : {})
  }
}

function currentCacheTokens(
  items: readonly AgentJournalRenderItem[],
  wholeJournal: AgentSessionContextUsage | undefined,
  minimumSequence: number,
  live: AgentSessionContextUsage | null | undefined
): AgentSessionCacheTokens | undefined {
  const clearedSequence = latestAgentSessionContextClearSequence(items)
  const loaded = latestStructuredAgentContextFacts(
    items,
    Math.max(minimumSequence, clearedSequence)
  )
  const fallback = clearedSequence > minimumSequence ? undefined : wholeJournal
  const persisted = cacheTokensAfter(undefined, { ...fallback, ...loaded })
  return live ? cacheTokensAfter(persisted, live) : persisted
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
  const cacheHitRate = cacheHitRateFromCacheTokens(
    currentCacheTokens(items, wholeJournal, minimumSequence, live)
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
