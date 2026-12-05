import { describe, expect, it } from 'vitest'
import { ANTIGRAVITY_ACP_DIALECT } from '@main/acp/acp-dialects/antigravity-dialect'
import { AcpTimelineTranslator } from '@main/acp/timeline/acp-timeline-translator'
import type { PromptResponse, Usage } from '@main/acp/generated/acp-protocol.generated'
import type { ProviderTimelineEvent } from '@main/native-chat/agent-session-timeline/provider-timeline-event'

const SESSION = 'session-1'

const AGY_USAGE: Usage = {
  inputTokens: 2287,
  outputTokens: 9,
  cachedReadTokens: 16866,
  cachedWriteTokens: 0,
  thoughtTokens: 7,
  totalTokens: 19162
}

function answeredPrompt(result: PromptResponse): ProviderTimelineEvent[] {
  const lane = new AcpTimelineTranslator({ sessionId: SESSION, dialect: ANTIGRAVITY_ACP_DIALECT })
  lane.openPrompt('prompt-1', 1)
  lane.notification(
    'session/update',
    {
      sessionId: SESSION,
      update: { sessionUpdate: 'agent_message_chunk', content: { type: 'text', text: 'hi' } }
    },
    2
  )
  lane.notification(
    'session/update',
    { sessionId: SESSION, update: { sessionUpdate: 'usage_update', size: 1048576, used: 19153 } },
    2
  )
  return lane.promptResult('prompt-1', result, 3)
}

function turnTokenFacts(events: ProviderTimelineEvent[]): unknown[] {
  return events.flatMap((event): unknown[] => {
    if (event.type === 'turn.end') {
      return [{ end: event.turn }]
    }
    if (event.type === 'context.usage' && 'turnTokens' in event.usage) {
      return [{ turnTokens: event.usage.turnTokens, turn: event.join?.turn }]
    }
    return []
  })
}

describe('ACP prompt response usage', () => {
  it('records the turn token usage Antigravity reports, on the turn it ends', () => {
    const facts = turnTokenFacts(answeredPrompt({ stopReason: 'end_turn', usage: AGY_USAGE }))
    expect(facts).toHaveLength(2)
    const [usage, end] = facts
    expect(usage).toEqual({
      turnTokens: {
        usage: {
          inputTokens: 2287,
          cacheReadInputTokens: 16866,
          cacheCreationInputTokens: 0,
          outputTokens: 9
        },
        capturedAt: 3
      },
      turn: expect.any(String)
    })
    expect(end).toEqual({ end: (usage as { turn: string }).turn })
  })

  it('records nothing when the response carries no usage', () => {
    expect(turnTokenFacts(answeredPrompt({ stopReason: 'end_turn' }))).toEqual([
      { end: expect.any(String) }
    ])
  })

  it('records nothing when the usage does not state cache reads', () => {
    const { cachedReadTokens: _omitted, ...usage } = AGY_USAGE
    expect(turnTokenFacts(answeredPrompt({ stopReason: 'end_turn', usage }))).toEqual([
      { end: expect.any(String) }
    ])
  })
})
