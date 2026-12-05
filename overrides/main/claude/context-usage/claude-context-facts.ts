import { ClaudeContextFacts as UpstreamClaudeContextFacts } from '@upstream-main/claude/context-usage/claude-context-facts'
import { claudeTokenUsage } from '@main/claude/context-usage/claude-context-usage'
import { claudeRecord } from '@main/claude/structured/journal/claude-structured-item-translation'
import type { ClaudeOpenTurn } from '@main/claude/structured/turns/claude-open-turn'
import { isRootClaudeFrame } from '@main/claude/structured/turns/claude-turn-opening'
import type { StructuredAgentSessionEventSink } from '@main/native-chat/agent-session-wire/journal-ingress/structured-agent-session-event-sink'
import { writeAgentJournalTurnRow } from '@main/native-chat/agent-session-timeline/agent-journal-turn-row-revision'
import {
  contextTokensFromUsage,
  type AgentSessionContextUsage
} from '@shared/agent-session/conversation-context/agent-session-context-usage'
import { agentJournalItemKey } from '@shared/agent-session/journal/agent-session-journal-item-key'

export type {
  ClaudeContextReportListener,
  ClaudeContextReportTarget
} from '@upstream-main/claude/context-usage/claude-context-facts'

export class ClaudeContextFacts extends UpstreamClaudeContextFacts {
  private lastObservedResponse: string | null = null

  constructor(
    private readonly openTurn: ClaudeOpenTurn,
    private readonly journal: StructuredAgentSessionEventSink
  ) {
    super(openTurn, journal)
  }

  override observeResponse(message: Record<string, unknown>, observedAt: number): void {
    super.observeResponse(message, observedAt)
    if (message.type !== 'assistant' || !isRootClaudeFrame(message)) {
      return
    }
    const usage = claudeTokenUsage(claudeRecord(message.message)?.usage)
    if (!usage || contextTokensFromUsage(usage) === 0) {
      return
    }
    const identity = this.openTurn.identity
    const observed = JSON.stringify([identity ? agentJournalItemKey(identity) : null, usage])
    if (observed === this.lastObservedResponse) {
      return
    }
    this.lastObservedResponse = observed
    const contextUsage: AgentSessionContextUsage = {
      observedTokens: { scope: 'response', usage, capturedAt: observedAt }
    }
    writeAgentJournalTurnRow(
      this.journal,
      identity ? { identity } : { newest: true },
      { contextUsage },
      { publish: true }
    )
  }
}
