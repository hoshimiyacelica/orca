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

export type AgentSessionTurnTokens = {
  usage: AgentSessionTokenUsage
  capturedAt: number
}

export type AgentSessionContextUsage = UpstreamAgentSessionContextUsage & {
  turnTokens?: AgentSessionTurnTokens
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
