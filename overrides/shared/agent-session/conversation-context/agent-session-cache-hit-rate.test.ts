import { describe, expect, it } from 'vitest'
import type { AgentSessionContextUsage } from '@shared/agent-session/conversation-context/agent-session-context-usage'
import { selectStructuredAgentSessionContextUsage } from '@shared/agent-session/conversation-context/structured-agent-session-context-usage'
import type { AgentJournalRenderItem } from '@shared/agent-session/journal/agent-session-journal-types'

function turnRow(sequence: number, contextUsage: AgentSessionContextUsage): AgentJournalRenderItem {
  return {
    itemId: `turn-${sequence}`,
    revision: 1,
    sequence,
    observedAt: sequence,
    body: { kind: 'turn', turnId: `turn-${sequence}`, state: 'completed', contextUsage }
  }
}

function cacheHitRateOf(rows: AgentJournalRenderItem[]) {
  return selectStructuredAgentSessionContextUsage(rows, undefined)?.cacheHitRate ?? null
}

const acpUsageUpdate: AgentSessionContextUsage = {
  window: { tokens: 1048576, capturedAt: 2 },
  used: {
    kind: 'estimate',
    capturedAt: 2,
    usage: {
      inputTokens: 19153,
      cacheReadInputTokens: 0,
      cacheCreationInputTokens: 0,
      outputTokens: 0
    }
  }
}

describe('cache hit rate on the context usage summary', () => {
  it("reads Claude's newest response as a per-response hit rate", () => {
    const rate = cacheHitRateOf([
      turnRow(1, {
        window: { tokens: 200000, capturedAt: 1 },
        used: {
          kind: 'estimate',
          capturedAt: 1,
          usage: {
            inputTokens: 1200,
            cacheCreationInputTokens: 800,
            cacheReadInputTokens: 18000,
            outputTokens: 50
          }
        }
      })
    ])
    expect(rate).toEqual({ ratio: 0.9, scope: 'response' })
  })

  it("reads Antigravity's prompt response usage as a per-turn hit rate", () => {
    const rate = cacheHitRateOf([
      turnRow(1, {
        ...acpUsageUpdate,
        turnTokens: {
          usage: {
            inputTokens: 2287,
            cacheReadInputTokens: 16866,
            cacheCreationInputTokens: 0,
            outputTokens: 9
          },
          capturedAt: 3
        }
      })
    ])
    expect(rate?.scope).toBe('turn')
    expect(rate?.ratio).toBeCloseTo(16866 / (2287 + 16866))
  })

  it('shows no rate when the source reports no cache counts', () => {
    expect(cacheHitRateOf([turnRow(1, acpUsageUpdate)])).toBeNull()
    expect(cacheHitRateOf([])).toBeNull()
  })
})
