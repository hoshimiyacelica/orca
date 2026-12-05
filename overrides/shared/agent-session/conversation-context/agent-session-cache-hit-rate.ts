import type {
  AgentSessionCacheTokens,
  AgentSessionCacheTokenScope,
  AgentSessionContextUsage,
  AgentSessionTokenUsage
} from '@shared/agent-session/conversation-context/agent-session-context-usage'

export type AgentSessionCacheHitRate = {
  ratio: number
  scope: AgentSessionCacheTokenScope
}

function reportsCache(usage: AgentSessionTokenUsage): boolean {
  return usage.cacheReadInputTokens > 0 || usage.cacheCreationInputTokens > 0
}

export function cacheTokensAfter(
  previous: AgentSessionCacheTokens | undefined,
  facts: AgentSessionContextUsage
): AgentSessionCacheTokens | undefined {
  const kept = facts.cacheTokens ?? previous
  const { used } = facts
  if (!used || (kept && used.capturedAt < kept.capturedAt)) {
    return kept
  }
  if (used.kind === 'estimate' && reportsCache(used.usage)) {
    return { kind: 'counts', scope: 'response', usage: used.usage, capturedAt: used.capturedAt }
  }
  if (used.kind === 'unknown') {
    return { kind: 'reset', capturedAt: used.capturedAt }
  }
  return kept
}

export function cacheHitRateFromCacheTokens(
  tokens: AgentSessionCacheTokens | undefined
): AgentSessionCacheHitRate | null {
  if (tokens?.kind !== 'counts') {
    return null
  }
  const { inputTokens, cacheReadInputTokens, cacheCreationInputTokens } = tokens.usage
  const read = inputTokens + cacheReadInputTokens + cacheCreationInputTokens
  return read > 0 ? { ratio: cacheReadInputTokens / read, scope: tokens.scope } : null
}
