import type { NativeChatStructuredComposerTransport } from '@/components/native-chat/composer/submit/native-chat-structured-composer-transport'
import type { AgentSessionCacheHitRate } from '@shared/agent-session/conversation-context/agent-session-cache-hit-rate'
import type { StructuredAgentContextUsage } from '@shared/agent-session/conversation-context/structured-agent-session-context-usage'

export function useNativeChatCacheHitRate(
  structuredTransport: Pick<NativeChatStructuredComposerTransport, 'contextUsage'> | undefined
): AgentSessionCacheHitRate | null {
  const usage: StructuredAgentContextUsage | null = structuredTransport?.contextUsage ?? null
  return usage?.cacheHitRate ?? null
}
