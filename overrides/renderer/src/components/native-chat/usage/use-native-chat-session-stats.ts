import type { NativeChatStructuredComposerTransport } from '@/components/native-chat/composer/submit/native-chat-structured-composer-transport'
import type { StructuredAgentContextUsage } from '@shared/agent-session/conversation-context/structured-agent-session-context-usage'
import {
  promptTokens,
  type AgentSessionTokenTotals
} from '@shared/agent-session/conversation-context/agent-session-turn-tokens'

export type NativeChatSessionStats = AgentSessionTokenTotals & {
  totalTokens: number
  cacheHitRatio: number | null
}

export function useNativeChatSessionStats(
  structuredTransport: Pick<NativeChatStructuredComposerTransport, 'contextUsage'> | undefined
): NativeChatSessionStats | null {
  const usage: StructuredAgentContextUsage | null = structuredTransport?.contextUsage ?? null
  const totals = usage?.sessionTokens
  if (!totals) {
    return null
  }
  const prompt = promptTokens(totals.usage)
  return {
    ...totals,
    totalTokens: prompt + totals.usage.outputTokens,
    cacheHitRatio: prompt > 0 ? totals.usage.cacheReadInputTokens / prompt : null
  }
}
