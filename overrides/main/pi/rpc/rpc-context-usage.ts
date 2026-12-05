import { PiRpcContextUsage as UpstreamPiRpcContextUsage } from '@upstream-main/pi/rpc/rpc-context-usage'
import type { ProviderTimelineEvent } from '@main/native-chat/agent-session-timeline/provider-timeline-event'
import type { AgentSessionContextUsage } from '@shared/agent-session/conversation-context/agent-session-context-usage'

function withObservedResponse(event: ProviderTimelineEvent): ProviderTimelineEvent {
  if (event.type !== 'context.usage' || event.usage.used?.kind !== 'estimate') {
    return event
  }
  const { usage, capturedAt } = event.usage.used
  const observed: AgentSessionContextUsage = {
    ...event.usage,
    observedTokens: { scope: 'response', usage, capturedAt }
  }
  return { ...event, usage: observed }
}

export class PiRpcContextUsage extends UpstreamPiRpcContextUsage {
  override live(value: unknown, at: number): ProviderTimelineEvent[] {
    return super.live(value, at).map(withObservedResponse)
  }
}
