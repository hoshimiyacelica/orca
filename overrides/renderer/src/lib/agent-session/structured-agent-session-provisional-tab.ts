import {
  beginStructuredAgentSessionProvisionalLaunch as beginUpstreamProvisionalLaunch,
  type ProvisionalLaunchArgs,
  type StructuredAgentSessionProvisionalLaunch
} from '@upstream/lib/agent-session/structured-agent-session-provisional-tab'
import { structuredLaunchSlotTabId } from '@/lib/agent-session/launch/structured-agent-session-launch-slot'
import {
  markThreadDraftBackgroundTab,
  takeThreadDraftBackgroundLaunch
} from '@/features/thread-draft/thread-draft-background-launch'

export {
  structuredLaunchOwner,
  type ProvisionalLaunchArgs,
  type StructuredAgentSessionProvisionalLaunch
} from '@upstream/lib/agent-session/structured-agent-session-provisional-tab'

function recordingBackgroundTab(
  plan: ProvisionalLaunchArgs['plan']
): ProvisionalLaunchArgs['plan'] {
  return {
    ...plan,
    begin: (hooks, target) => {
      const handle = plan.begin(hooks, target)
      if (handle) {
        markThreadDraftBackgroundTab(structuredLaunchSlotTabId(handle.sessionId))
      }
      return handle
    }
  }
}

export function beginStructuredAgentSessionProvisionalLaunch(
  args: ProvisionalLaunchArgs
): StructuredAgentSessionProvisionalLaunch | null {
  if (!takeThreadDraftBackgroundLaunch(args.plan.requestId)) {
    return beginUpstreamProvisionalLaunch(args)
  }
  return beginUpstreamProvisionalLaunch({
    ...args,
    activate: false,
    plan: recordingBackgroundTab(args.plan)
  })
}
