import type {
  AgentSessionContextUsage,
  AgentSessionTokenUsage
} from '@shared/agent-session/conversation-context/agent-session-context-usage'

export type AgentSessionCacheHitScope = 'response' | 'turn'

export type AgentSessionCacheHitRate = {
  ratio: number
  scope: AgentSessionCacheHitScope
}

type CacheHitCandidate = {
  usage: AgentSessionTokenUsage
  capturedAt: number
  scope: AgentSessionCacheHitScope
}

function reportsCache(usage: AgentSessionTokenUsage): boolean {
  return usage.cacheReadInputTokens > 0 || usage.cacheCreationInputTokens > 0
}

function cacheHitCandidates({ used, turnTokens }: AgentSessionContextUsage): CacheHitCandidate[] {
  return [
    ...(used?.kind === 'estimate' && reportsCache(used.usage)
      ? [{ usage: used.usage, capturedAt: used.capturedAt, scope: 'response' as const }]
      : []),
    ...(turnTokens ? [{ ...turnTokens, scope: 'turn' as const }] : [])
  ]
}

function cacheHitRatio(usage: AgentSessionTokenUsage): number | null {
  const read = usage.inputTokens + usage.cacheReadInputTokens + usage.cacheCreationInputTokens
  return read > 0 ? usage.cacheReadInputTokens / read : null
}

export function cacheHitRateFromContextFacts(
  facts: AgentSessionContextUsage
): AgentSessionCacheHitRate | null {
  const newest = cacheHitCandidates(facts).reduce<CacheHitCandidate | null>(
    (best, candidate) => (best && best.capturedAt > candidate.capturedAt ? best : candidate),
    null
  )
  if (!newest) {
    return null
  }
  const ratio = cacheHitRatio(newest.usage)
  return ratio === null ? null : { ratio, scope: newest.scope }
}
