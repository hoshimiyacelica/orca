import type { AgentTabLaunchOutcome } from '@/lib/agent-session/launch/new-tab/launch-agent-in-new-tab-host-agents'

const backgroundRequests = new Set<string>()
const backgroundTabIds = new Set<string>()

export function markThreadDraftBackgroundTab(tabId: string): void {
  backgroundTabIds.add(tabId)
}

export function consumeThreadDraftBackgroundTab(tabId: string): boolean {
  return backgroundTabIds.delete(tabId)
}

export function clearThreadDraftBackgroundTabs(): void {
  backgroundTabIds.clear()
}

export function markThreadDraftBackgroundLaunch(requestId: string): void {
  backgroundRequests.add(requestId)
}

export function takeThreadDraftBackgroundLaunch(requestId: string | undefined): boolean {
  return requestId !== undefined && backgroundRequests.delete(requestId)
}

export function enteredProvisionalLaunch(outcome: AgentTabLaunchOutcome): boolean {
  return outcome !== null && !('refused' in outcome) && outcome.surface.kind !== 'local-terminal'
}

export function launchAsBackground(
  requestId: string,
  launch: () => AgentTabLaunchOutcome
): AgentTabLaunchOutcome {
  markThreadDraftBackgroundLaunch(requestId)
  let outcome: AgentTabLaunchOutcome
  try {
    outcome = launch()
  } catch (error) {
    takeThreadDraftBackgroundLaunch(requestId)
    throw error
  }
  if (!enteredProvisionalLaunch(outcome)) {
    takeThreadDraftBackgroundLaunch(requestId)
  }
  return outcome
}
