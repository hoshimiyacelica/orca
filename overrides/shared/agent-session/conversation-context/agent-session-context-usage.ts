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

export type AgentSessionTokenObservationScope = 'response' | 'turn'

export type AgentSessionObservedTokens = {
  scope: AgentSessionTokenObservationScope
  usage: AgentSessionTokenUsage
  capturedAt: number
}

export type AgentSessionTurnTokens = {
  usage: AgentSessionTokenUsage
  responses: number | null
  last: AgentSessionTokenUsage
  capturedAt: number
}

export type AgentSessionContextUsage = UpstreamAgentSessionContextUsage & {
  observedTokens?: AgentSessionObservedTokens
  turnTokens?: AgentSessionTurnTokens
}

function sameTokenUsage(left: AgentSessionTokenUsage, right: AgentSessionTokenUsage): boolean {
  return (
    left.inputTokens === right.inputTokens &&
    left.cacheCreationInputTokens === right.cacheCreationInputTokens &&
    left.cacheReadInputTokens === right.cacheReadInputTokens &&
    left.outputTokens === right.outputTokens
  )
}

function sameTurnTokens(
  left: AgentSessionTurnTokens | undefined,
  right: AgentSessionTurnTokens | undefined,
  includeCapturedAt: boolean
): boolean {
  if (left === right) {
    return true
  }
  if (!left || !right || (includeCapturedAt && left.capturedAt !== right.capturedAt)) {
    return false
  }
  return (
    left.responses === right.responses &&
    sameTokenUsage(left.usage, right.usage) &&
    sameTokenUsage(left.last, right.last)
  )
}

export function sameAgentSessionContextUsage(
  left: AgentSessionContextUsage | null | undefined,
  right: AgentSessionContextUsage | null | undefined
): boolean {
  return (
    sameUpstreamContextUsage(left, right) &&
    sameTurnTokens(left?.turnTokens, right?.turnTokens, true)
  )
}

export function sameAgentSessionContextUsageFacts(
  left: AgentSessionContextUsage | null | undefined,
  right: AgentSessionContextUsage | null | undefined
): boolean {
  return (
    sameUpstreamContextUsageFacts(left, right) &&
    sameTurnTokens(left?.turnTokens, right?.turnTokens, false)
  )
}
