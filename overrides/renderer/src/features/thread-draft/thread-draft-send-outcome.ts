import type { AgentTabLaunchOutcome } from '@/lib/agent-session/launch/new-tab/launch-agent-in-new-tab-host-agents'
import type { ThreadDraftMode } from '@/features/thread-draft/thread-draft-model'

export function threadDraftLaunched(outcome: AgentTabLaunchOutcome): boolean {
  return outcome !== null && !('refused' in outcome)
}

export function settleThreadDraftSend(input: {
  mode: ThreadDraftMode
  outcome: AgentTabLaunchOutcome
  closeDraft: () => void
  renewDraft: () => void
}): boolean {
  const launched = threadDraftLaunched(input.outcome)
  if (launched) {
    if (input.mode === 'foreground') {
      input.closeDraft()
    } else {
      input.renewDraft()
    }
  }
  return launched
}
