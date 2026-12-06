import {
  beginStructuredAgentSessionProvisionalLaunch as beginUpstreamProvisionalLaunch,
  type ProvisionalLaunchArgs,
  type StructuredAgentSessionProvisionalLaunch
} from '@upstream/lib/agent-session/structured-agent-session-provisional-tab'
import { takeThreadDraftBackgroundLaunch } from '@/features/thread-draft/thread-draft-background-launch'

export {
  structuredLaunchOwner,
  type ProvisionalLaunchArgs,
  type StructuredAgentSessionProvisionalLaunch
} from '@upstream/lib/agent-session/structured-agent-session-provisional-tab'

export function beginStructuredAgentSessionProvisionalLaunch(
  args: ProvisionalLaunchArgs
): StructuredAgentSessionProvisionalLaunch | null {
  return beginUpstreamProvisionalLaunch(
    takeThreadDraftBackgroundLaunch(args.plan.requestId) ? { ...args, activate: false } : args
  )
}
