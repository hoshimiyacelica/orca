import { describe, expect, it } from 'vitest'
import {
  agentJournalTurnRowReservedBytes,
  resolveAgentJournalTurnRowWrite,
  type AgentJournalTurnRowWrite
} from '@main/native-chat/agent-session-timeline/agent-journal-turn-row-revision'
import type { AgentSessionContextUsage } from '@shared/agent-session/conversation-context/agent-session-context-usage'
import { isAdmissibleAgentSessionContextUsage } from '@shared/agent-session/conversation-context/agent-session-context-usage-schema'
import type { AgentJournalItemIdentity } from '@shared/agent-session/journal/agent-session-journal-identity'
import { agentJournalItemKey } from '@shared/agent-session/journal/agent-session-journal-item-key'
import {
  AgentJournalItemBodySchema,
  isAdmissibleAgentJournalItemBody
} from '@shared/agent-session/journal/agent-session-journal-schemas'
import type { AgentJournalTurnItem } from '@shared/agent-session/journal/agent-session-journal-types'
import { readAgentJournalTurn } from '@shared/agent-session/lifecycle/records/agent-session-turn-record'

const identity: AgentJournalItemIdentity = { provider: 'orca', clientMessageId: 'turn-1' }

const usageUpdateFacts: AgentSessionContextUsage = {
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

const turnTokensFacts: AgentSessionContextUsage = {
  turnTokens: {
    usage: {
      inputTokens: 2287,
      cacheReadInputTokens: 16866,
      cacheCreationInputTokens: 0,
      outputTokens: 9
    },
    capturedAt: 3
  }
}

function endedTurnRow(): AgentJournalTurnItem {
  return { kind: 'turn', turnId: 'turn-1', state: 'completed', contextUsage: usageUpdateFacts }
}

function writeTurnRow(row: AgentJournalTurnItem, write: AgentJournalTurnRowWrite) {
  const view = {
    itemBody: (itemId: string) => (itemId === agentJournalItemKey(identity) ? row : null),
    newestTurn: () => null,
    contextWindowHeld: () => true
  }
  const target = { identity }
  return resolveAgentJournalTurnRowWrite(
    view,
    target,
    write,
    agentJournalTurnRowReservedBytes(target, write)
  )
}

describe('turn token usage on the journal turn row', () => {
  it('keeps the context facts the row held and adds the turn token usage', () => {
    const written = writeTurnRow(endedTurnRow(), { contextUsage: turnTokensFacts })
    const facts: AgentSessionContextUsage | undefined = written?.body.contextUsage
    expect(facts).toEqual({ ...usageUpdateFacts, ...turnTokensFacts })
  })

  it('writes nothing when the row already holds the same turn token usage', () => {
    const written = writeTurnRow(endedTurnRow(), { contextUsage: turnTokensFacts })
    expect(written).not.toBeNull()
    expect(written && writeTurnRow(written.body, { contextUsage: turnTokensFacts })).toBeNull()
  })

  it('reads the turn token usage back from the stored row', () => {
    const written = writeTurnRow(endedTurnRow(), { contextUsage: turnTokensFacts })
    const stored: unknown = JSON.parse(JSON.stringify(written?.body))
    const read = AgentJournalItemBodySchema.parse(stored)
    expect(isAdmissibleAgentJournalItemBody(read)).toBe(true)
    const facts: AgentSessionContextUsage | undefined = isAdmissibleAgentJournalItemBody(read)
      ? readAgentJournalTurn(read)?.contextUsage
      : undefined
    expect(facts?.turnTokens).toEqual(turnTokensFacts.turnTokens)
  })

  it('rejects turn token usage with a negative count', () => {
    expect(
      isAdmissibleAgentSessionContextUsage({
        turnTokens: {
          usage: {
            inputTokens: -1,
            cacheReadInputTokens: 0,
            cacheCreationInputTokens: 0,
            outputTokens: 0
          },
          capturedAt: 3
        }
      })
    ).toBe(false)
  })
})
