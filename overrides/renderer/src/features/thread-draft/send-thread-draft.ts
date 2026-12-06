import { activateAndRevealWorkspace } from '@/lib/workspace/activation/worktree-activation'
import { captureAgentTabLaunchContext } from '@/lib/agent-session/launch/pane/agent-tab-launch-context'
import { launchAgentInNewTabWithOutcome } from '@/lib/agent-session/launch/new-tab/launch-agent-in-new-tab'
import type { AgentTabLaunchOutcome } from '@/lib/agent-session/launch/new-tab/launch-agent-in-new-tab-host-agents'
import { launchAsBackground } from '@/features/thread-draft/thread-draft-background-launch'
import { keepThreadDraftOpenDuring } from '@/features/thread-draft/open-thread-draft'
import {
  threadDraftLaunchArgs,
  type SendableThreadDraft,
  type ThreadDraftMode
} from '@/features/thread-draft/thread-draft-model'

export function sendThreadDraft(input: {
  draft: SendableThreadDraft
  mode: ThreadDraftMode
  requestId: string
}): AgentTabLaunchOutcome {
  const { draft, mode, requestId } = input
  const { workspaceId, hostId } = draft.target
  if (mode === 'background') {
    return keepThreadDraftOpenDuring(() =>
      launchAsBackground(requestId, () =>
        launchAgentInNewTabWithOutcome(threadDraftLaunchArgs({ draft, mode, requestId }))
      )
    )
  }
  return keepThreadDraftOpenDuring(() => {
    const activated = activateAndRevealWorkspace(workspaceId, {
      executionHostId: hostId,
      revealInSidebar: false,
      clearSidebarFilters: false
    })
    if (activated === false) {
      return null
    }
    const context = captureAgentTabLaunchContext(workspaceId)
    return launchAgentInNewTabWithOutcome(
      threadDraftLaunchArgs({ draft, mode, requestId, context })
    )
  })
}
