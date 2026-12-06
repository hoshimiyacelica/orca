import { useCallback } from 'react'
import type { KeyboardEvent } from 'react'
import type {
  SessionOptionDescriptor,
  SessionOptionsSurface
} from '@shared/native-chat/input/native-chat-session-options'
import { isReadOnlySessionOptionValue } from '@shared/native-chat/input/native-chat-session-options'
import { effortSliderLevels } from '@/components/native-chat/session/options/controls/native-chat-effort-levels'
import { nextEffortLevel } from '@/components/native-chat/session/options/controls/native-chat-effort-cycle'
import { runSessionOptionSurfaceCall } from '@/components/native-chat/session/options/controls/native-chat-session-option-surface-call'
import { withPendingValue } from '@/components/native-chat/session/options/controls/native-chat-session-option-pending-pick'
import { useNativeChatSessionOptionPicks } from '@/components/native-chat/session/options/controls/use-native-chat-session-option-picks'

const isEffortLevels = (descriptor: SessionOptionDescriptor): boolean =>
  descriptor.category === 'thought_level' && descriptor.kind.type === 'select' && !descriptor.action

export function useNativeChatEffortShiftTab({
  surface,
  snapshot,
  isWorking,
  blocked
}: {
  surface: SessionOptionsSurface | null
  snapshot: SessionOptionDescriptor[]
  isWorking: boolean
  blocked: boolean
}): (event: KeyboardEvent<HTMLElement>) => boolean {
  const { pending, markPending } = useNativeChatSessionOptionPicks()
  return useCallback(
    (event) => {
      const plainShiftTab =
        event.key === 'Tab' && event.shiftKey && !event.altKey && !event.ctrlKey && !event.metaKey
      if (!plainShiftTab || blocked || !surface || event.nativeEvent.isComposing) {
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
      const levels = effortSliderLevels(effort.kind.choices).stops.map((stop) => stop.value)
      const current = effort.valueSource === 'unknown' ? undefined : effort.kind.currentValue
      const next = nextEffortLevel(levels, current)
      if (next === undefined) {
        return false
      }
      event.preventDefault()
      if (!pending.has(effort.id)) {
        runSessionOptionSurfaceCall({ id: effort.id, value: next }, markPending(effort.id), () =>
          surface.setOption(effort.id, next)
        )
      }
      return true
    },
    [blocked, surface, snapshot, isWorking, pending, markPending]
  )
}
