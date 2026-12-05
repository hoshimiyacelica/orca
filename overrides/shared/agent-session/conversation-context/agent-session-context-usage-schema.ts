import * as z from 'zod'
import { AgentSessionContextUsageSchema as UpstreamAgentSessionContextUsageSchema } from '@upstream-shared/agent-session/conversation-context/agent-session-context-usage-schema'
import type { AgentSessionContextUsage } from '@shared/agent-session/conversation-context/agent-session-context-usage'
import { lazyZodSchema } from '@shared/schema/lazy-zod-schema'

export * from '@upstream-shared/agent-session/conversation-context/agent-session-context-usage-schema'

const TokenCount = lazyZodSchema(() => z.number().finite().nonnegative())

const TurnTokens = lazyZodSchema(() =>
  z.object({
    usage: z.object({
      inputTokens: TokenCount,
      cacheCreationInputTokens: TokenCount,
      cacheReadInputTokens: TokenCount,
      outputTokens: TokenCount
    }),
    capturedAt: z.number().finite()
  })
)

export const AgentSessionContextUsageSchema = lazyZodSchema(() =>
  UpstreamAgentSessionContextUsageSchema.extend({ turnTokens: TurnTokens.optional() })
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
