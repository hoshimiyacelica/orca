import React from 'react'
import {
  getStructuredAgentSessionLaunchLifecycle,
  type StructuredAgentSessionLaunchLifecycle
} from '@/lib/agent-session/launch/structured-agent-session-launch-registry'
import { subscribeStructuredAgentLaunchStatus } from '@/lib/agent-session/launch/structured-agent-session-launch-state-store'
import { getStructuredAgentSessionStatusFeed } from '@/runtime/native-chat/status/structured-agent-session-status-feed'
import type { RuntimeClientTarget } from '@shared/remote-runtime/host-catalog/runtime-client-target'
import type {
  SessionLifecycle,
  StructuredThreadAddress
} from '@/components/sidebar-chats/sidebar-chat-rows'

const LAUNCH_LIFECYCLE_PHASE: Readonly<
  Record<StructuredAgentSessionLaunchLifecycle, SessionLifecycle>
> = {
  pending: 'starting',
  'visibility-unknown': null,
  failed: 'launch-failed',
  published: null,
  cancelled: null
}

const FIELD_SEPARATOR = '\t'
const ENTRY_SEPARATOR = '\n'

export function sessionPhaseKey(address: StructuredThreadAddress): string {
  return JSON.stringify([address.target, address.workspaceId, address.sessionId])
}

function phaseOf(
  address: StructuredThreadAddress,
  hostStarting: boolean
): Exclude<SessionLifecycle, null> | null {
  const launch = getStructuredAgentSessionLaunchLifecycle(address.workspaceId, address.sessionId)
  const lifecycle = launch ? LAUNCH_LIFECYCLE_PHASE[launch] : null
  if (lifecycle === 'launch-failed') {
    return lifecycle
  }
  return hostStarting || lifecycle === 'starting' ? 'starting' : null
}

function hostStartingOf(address: StructuredThreadAddress): boolean {
  return address.target
    ? getStructuredAgentSessionStatusFeed(address.target).getSnapshot().get(address.sessionId)
        ?.hostExecutionPhase === 'starting'
    : false
}

function encodePhases(addresses: readonly StructuredThreadAddress[]): string {
  const entries: string[] = []
  for (const address of addresses) {
    const phase = phaseOf(address, hostStartingOf(address))
    if (phase) {
      entries.push(`${sessionPhaseKey(address)}${FIELD_SEPARATOR}${phase}`)
    }
  }
  return entries.join(ENTRY_SEPARATOR)
}

function decodePhases(encoded: string): ReadonlyMap<string, SessionLifecycle> {
  const phases = new Map<string, SessionLifecycle>()
  for (const entry of encoded ? encoded.split(ENTRY_SEPARATOR) : []) {
    const [key, phase] = entry.split(FIELD_SEPARATOR)
    phases.set(key, phase === 'launch-failed' ? 'launch-failed' : 'starting')
  }
  return phases
}

type TrackedSession = Readonly<{ target: RuntimeClientTarget; sessionId: string }>

type SessionPhaseKeyParts = [RuntimeClientTarget | null, string, string]

function trackedSessionsOf(identity: string): readonly TrackedSession[] {
  return identity.split(ENTRY_SEPARATOR).flatMap((key) => {
    if (!key) {
      return []
    }
    const [target, , sessionId]: SessionPhaseKeyParts = JSON.parse(key)
    return target ? [{ target, sessionId }] : []
  })
}

export function useStructuredSessionPhases(
  addresses: readonly StructuredThreadAddress[]
): ReadonlyMap<string, SessionLifecycle> {
  const identity = addresses.map(sessionPhaseKey).join(ENTRY_SEPARATOR)
  const tracked = React.useMemo(() => trackedSessionsOf(identity), [identity])
  const subscribe = React.useCallback(
    (listener: () => void) => {
      const releases = tracked.flatMap(({ target, sessionId }) => {
        const feed = getStructuredAgentSessionStatusFeed(target)
        return [feed.activate(), feed.subscribeSession(sessionId, listener)]
      })
      releases.push(subscribeStructuredAgentLaunchStatus(() => listener()))
      return () => releases.forEach((release) => release())
    },
    [tracked]
  )
  const encoded = React.useSyncExternalStore(
    subscribe,
    () => encodePhases(addresses),
    () => ''
  )
  return React.useMemo(() => decodePhases(encoded), [encoded])
}
