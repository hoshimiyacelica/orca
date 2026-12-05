import {
  sameAgentSessionContextUsage as sameUpstreamContextUsage,
  sameAgentSessionContextUsageFacts as sameUpstreamContextUsageFacts,
  type AgentSessionContextUsage as UpstreamAgentSessionContextUsage,
  type AgentSessionTokenUsage
} from '@upstream-shared/agent-session/conversation-context/agent-session-context-usage'

export {
  contextTokensFromUsage,
  MAX_CONTEXT_CATEGORIES,
  MAX_CONTEXT_CATEGORY_NAME_CHARS,
  MAX_CONTEXT_MODEL_ID_CHARS,
  type AgentSessionContextReport,
  type AgentSessionContextUsageCategory,
  type AgentSessionContextUsed,
  type AgentSessionContextWindow,
  type AgentSessionTokenUsage
} from '@upstream-shared/agent-session/conversation-context/agent-session-context-usage'

export type AgentSessionCacheTokenScope = 'response' | 'turn'

export type AgentSessionCacheTokens =
  | {
      kind: 'counts'
      scope: AgentSessionCacheTokenScope
      usage: AgentSessionTokenUsage
      capturedAt: number
    }
  | { kind: 'reset'; capturedAt: number }

export type AgentSessionContextUsage = UpstreamAgentSessionContextUsage & {
  cacheTokens?: AgentSessionCacheTokens
}

function sameCacheTokens(
  left: AgentSessionCacheTokens | undefined,
  right: AgentSessionCacheTokens | undefined,
  includeCapturedAt: boolean
): boolean {
  if (left === right) {
    return true
  }
  if (
    !left ||
    !right ||
    left.kind !== right.kind ||
    (includeCapturedAt && left.capturedAt !== right.capturedAt)
  ) {
    return false
  }
  if (left.kind === 'reset' || right.kind === 'reset') {
    return true
  }
  return (
    left.scope === right.scope &&
    left.usage.inputTokens === right.usage.inputTokens &&
    left.usage.cacheCreationInputTokens === right.usage.cacheCreationInputTokens &&
    left.usage.cacheReadInputTokens === right.usage.cacheReadInputTokens &&
    left.usage.outputTokens === right.usage.outputTokens
  )
}

export function sameAgentSessionContextUsage(
  left: AgentSessionContextUsage | null | undefined,
  right: AgentSessionContextUsage | null | undefined
): boolean {
  return (
    sameUpstreamContextUsage(left, right) &&
    sameCacheTokens(left?.cacheTokens, right?.cacheTokens, true)
  )
}

export function sameAgentSessionContextUsageFacts(
  left: AgentSessionContextUsage | null | undefined,
  right: AgentSessionContextUsage | null | undefined
): boolean {
  return (
    sameUpstreamContextUsageFacts(left, right) &&
    sameCacheTokens(left?.cacheTokens, right?.cacheTokens, false)
  )
}
