import type {
  AgentSessionContextUsage,
  AgentSessionObservedTokens,
  AgentSessionTokenUsage,
  AgentSessionTurnTokens
} from '@shared/agent-session/conversation-context/agent-session-context-usage'
import type { AgentJournalRenderItem } from '@shared/agent-session/journal/agent-session-journal-types'
import { readAgentJournalTurn } from '@shared/agent-session/lifecycle/records/agent-session-turn-record'

export const NO_TOKENS: AgentSessionTokenUsage = {
  inputTokens: 0,
  cacheCreationInputTokens: 0,
  cacheReadInputTokens: 0,
  outputTokens: 0
}

export function addTokenUsage(
  left: AgentSessionTokenUsage,
  right: AgentSessionTokenUsage,
  sign: 1 | -1 = 1
): AgentSessionTokenUsage {
  return {
    inputTokens: left.inputTokens + sign * right.inputTokens,
    cacheCreationInputTokens: left.cacheCreationInputTokens + sign * right.cacheCreationInputTokens,
    cacheReadInputTokens: left.cacheReadInputTokens + sign * right.cacheReadInputTokens,
    outputTokens: left.outputTokens + sign * right.outputTokens
  }
}

export function promptTokens(usage: AgentSessionTokenUsage): number {
  return usage.inputTokens + usage.cacheReadInputTokens + usage.cacheCreationInputTokens
}

function sameRequest(held: AgentSessionTokenUsage, observed: AgentSessionTokenUsage): boolean {
  return (
    promptTokens(held) === 0 ||
    (held.inputTokens === observed.inputTokens &&
      held.cacheReadInputTokens === observed.cacheReadInputTokens &&
      held.cacheCreationInputTokens === observed.cacheCreationInputTokens)
  )
}

export function foldObservedTokens(
  held: AgentSessionTurnTokens | undefined,
  observed: AgentSessionObservedTokens
): AgentSessionTurnTokens {
  const { usage, capturedAt } = observed
  if (observed.scope === 'turn') {
    return { usage, responses: null, last: usage, capturedAt }
  }
  if (!held || held.responses === null) {
    return { usage, responses: 1, last: usage, capturedAt }
  }
  if (sameRequest(held.last, usage)) {
    const usageBeforeLast = addTokenUsage(held.usage, held.last, -1)
    return {
      usage: addTokenUsage(usageBeforeLast, usage),
      responses: Math.max(held.responses, 1),
      last: usage,
      capturedAt
    }
  }
  return {
    usage: addTokenUsage(held.usage, usage),
    responses: held.responses + 1,
    last: usage,
    capturedAt
  }
}

export type AgentSessionTokenTotals = {
  usage: AgentSessionTokenUsage
  turns: number
  responses: number | null
  durationMs: number
}

export function sessionTokenTotals(
  items: readonly Pick<AgentJournalRenderItem, 'body'>[]
): AgentSessionTokenTotals | null {
  let totals: AgentSessionTokenTotals | null = null
  for (const item of items) {
    const turn = item.body.kind === 'turn' ? readAgentJournalTurn(item.body) : null
    const facts: AgentSessionContextUsage | undefined = turn?.contextUsage
    const tokens = facts?.turnTokens
    if (!turn || !tokens) {
      continue
    }
    const previous = totals ?? { usage: NO_TOKENS, turns: 0, responses: 0, durationMs: 0 }
    totals = {
      usage: addTokenUsage(previous.usage, tokens.usage),
      turns: previous.turns + 1,
      responses:
        previous.responses === null || tokens.responses === null
          ? null
          : previous.responses + tokens.responses,
      durationMs: previous.durationMs + (turn.durationMs ?? 0)
    }
  }
  return totals
}
