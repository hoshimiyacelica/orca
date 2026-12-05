import * as z from 'zod'
import { AgentSessionContextUsageSchema as UpstreamAgentSessionContextUsageSchema } from '@upstream-shared/agent-session/conversation-context/agent-session-context-usage-schema'
import type { AgentSessionContextUsage } from '@shared/agent-session/conversation-context/agent-session-context-usage'
import { lazyZodSchema } from '@shared/schema/lazy-zod-schema'

const TokenCount = lazyZodSchema(() => z.number().finite().nonnegative())

const CapturedAt = lazyZodSchema(() => z.number().finite())

const CacheTokens = lazyZodSchema(() =>
  z.discriminatedUnion('kind', [
    z.object({
      kind: z.literal('counts'),
      scope: z.enum(['response', 'turn']),
      usage: z.object({
        inputTokens: TokenCount,
        cacheCreationInputTokens: TokenCount,
        cacheReadInputTokens: TokenCount,
        outputTokens: TokenCount
      }),
      capturedAt: CapturedAt
    }),
    z.object({ kind: z.literal('reset'), capturedAt: CapturedAt })
  ])
)

export const AgentSessionContextUsageSchema = lazyZodSchema(() =>
  UpstreamAgentSessionContextUsageSchema.extend({ cacheTokens: CacheTokens.optional() })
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
