import { useCallback } from 'react'
import type { KeyboardEvent } from 'react'
import type {
  SessionOptionDescriptor,
  SessionOptionsSurface
} from '@shared/native-chat/input/native-chat-session-options'
import { isReadOnlySessionOptionValue } from '@shared/native-chat/input/native-chat-session-options'
import { effortCycleStep } from '@/components/native-chat/session/options/controls/native-chat-effort-cycle'
import { runSessionOptionSurfaceCall } from '@/components/native-chat/session/options/controls/native-chat-session-option-surface-call'
import { withPendingValue } from '@/components/native-chat/session/options/controls/native-chat-session-option-pending-pick'
import { useNativeChatSessionOptionPicks } from '@/components/native-chat/session/options/controls/use-native-chat-session-option-picks'

const isEffortLevels = (descriptor: SessionOptionDescriptor): boolean =>
  descriptor.category === 'thought_level' && descriptor.kind.type === 'select' && !descriptor.action

export function useNativeChatEffortShiftTab({
  surface,
  snapshot,
  isWorking,
  blocked,
  isComposing
}: {
  surface: SessionOptionsSurface | null
  snapshot: SessionOptionDescriptor[]
  isWorking: boolean
  blocked: boolean
  isComposing: () => boolean
}): (event: KeyboardEvent<HTMLElement>) => boolean {
  const { pending, markPending } = useNativeChatSessionOptionPicks()
  return useCallback(
    (event) => {
      const plainShiftTab =
        event.key === 'Tab' && event.shiftKey && !event.altKey && !event.ctrlKey && !event.metaKey
      if (!plainShiftTab || blocked || !surface || event.nativeEvent.isComposing || isComposing()) {
        return false
      }
      const reported = snapshot.find(isEffortLevels)
      if (
        !reported ||
        reported.kind.type !== 'select' ||
        !reported.settable ||
        isReadOnlySessionOptionValue(reported) ||
        (isWorking && reported.transport !== 'agent-session')
      ) {
        return false
      }
      const effort = withPendingValue(reported, pending.get(reported.id) ?? null)
      if (effort.kind.type !== 'select') {
        return false
      }
      const step = effortCycleStep(effort.kind.choices, effort.kind.currentValue)
      if (step.type === 'none') {
        return false
      }
      event.preventDefault()
      if (step.type === 'set' && !pending.has(effort.id)) {
        runSessionOptionSurfaceCall(
          { id: effort.id, value: step.value },
          markPending(effort.id),
          () => surface.setOption(effort.id, step.value)
        )
      }
      return true
    },
    [blocked, isComposing, surface, snapshot, isWorking, pending, markPending]
  )
}
