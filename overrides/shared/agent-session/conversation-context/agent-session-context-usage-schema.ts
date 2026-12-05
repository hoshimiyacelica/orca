import * as z from 'zod'
import { AgentSessionContextUsageSchema as UpstreamAgentSessionContextUsageSchema } from '@upstream-shared/agent-session/conversation-context/agent-session-context-usage-schema'
import type { AgentSessionContextUsage } from '@shared/agent-session/conversation-context/agent-session-context-usage'
import { lazyZodSchema } from '@shared/schema/lazy-zod-schema'

const TokenCount = lazyZodSchema(() => z.number().finite().nonnegative())

const CapturedAt = lazyZodSchema(() => z.number().finite())

const TokenUsage = lazyZodSchema(() =>
  z.object({
    inputTokens: TokenCount,
    cacheCreationInputTokens: TokenCount,
    cacheReadInputTokens: TokenCount,
    outputTokens: TokenCount
  })
)

const ObservedTokens = lazyZodSchema(() =>
  z.object({
    scope: z.enum(['response', 'turn']),
    usage: TokenUsage,
    capturedAt: CapturedAt
  })
)

const TurnTokens = lazyZodSchema(() =>
  z.object({
    usage: TokenUsage,
    responses: z.number().int().nonnegative().nullable(),
    last: TokenUsage,
    capturedAt: CapturedAt
  })
)

export const AgentSessionContextUsageSchema = lazyZodSchema(() =>
  UpstreamAgentSessionContextUsageSchema.extend({
    observedTokens: ObservedTokens.optional(),
    turnTokens: TurnTokens.optional()
  })
)

export function isAdmissibleAgentSessionContextUsage(
  value: unknown
): value is AgentSessionContextUsage {
  return AgentSessionContextUsageSchema.validate(value)
}

type Admits<T extends true> = T
export type CanonicalContextUsageIsAdmissible = Admits<
  AgentSessionContextUsage extends z.input<typeof AgentSessionContextUsageSchema> ? true : false
>
