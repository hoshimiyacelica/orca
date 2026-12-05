import { AcpTimelineTranslator as UpstreamAcpTimelineTranslator } from '@upstream-main/acp/timeline/acp-timeline-translator'
import type { AcpPromptCancel } from '@main/acp/acp-dialects/acp-dialect'
import type { PromptResponse, Usage } from '@main/acp/generated/acp-protocol.generated'
import type { ProviderTimelineEvent } from '@main/native-chat/agent-session-timeline/provider-timeline-event'
import type {
  AgentSessionCacheTokens,
  AgentSessionContextUsage
} from '@shared/agent-session/conversation-context/agent-session-context-usage'

export type { AcpTimelineTranslatorOptions } from '@upstream-main/acp/timeline/acp-timeline-translator'

function acpTurnCacheTokens(
  usage: Usage | null | undefined,
  at: number
): AgentSessionCacheTokens | null {
  if (usage?.cachedReadTokens === undefined || usage.cachedReadTokens === null) {
    return null
  }
  return {
    kind: 'counts',
    scope: 'turn',
    usage: {
      inputTokens: usage.inputTokens,
      cacheReadInputTokens: usage.cachedReadTokens,
      cacheCreationInputTokens: usage.cachedWriteTokens ?? 0,
      outputTokens: usage.outputTokens
    },
    capturedAt: at
  }
}

export class AcpTimelineTranslator extends UpstreamAcpTimelineTranslator {
  override promptResult(
    clientMessageId: string,
    result: PromptResponse,
    at: number,
    cancel?: AcpPromptCancel
  ): ProviderTimelineEvent[] {
    const events = super.promptResult(clientMessageId, result, at, cancel)
    const cacheTokens = acpTurnCacheTokens(result.usage, at)
    const endAt = events.findIndex((event) => event.type === 'turn.end')
    const ended = events[endAt]
    if (!cacheTokens || ended?.type !== 'turn.end') {
      return events
    }
    const contextUsage: AgentSessionContextUsage = { cacheTokens }
    const usage: ProviderTimelineEvent = {
      type: 'context.usage',
      usage: contextUsage,
      join: { thread: this.providerSessionId, turn: ended.turn }
    }
    return [...events.slice(0, endAt), usage, ...events.slice(endAt)]
  }
}
