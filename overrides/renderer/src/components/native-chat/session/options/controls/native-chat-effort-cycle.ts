import type { SessionOptionSelectChoice } from '@shared/native-chat/input/native-chat-session-options'
import {
  ARGUMENTS_EFFORT,
  ULTRACODE_EFFORT,
  effortSliderLevels,
  isDefaultEffortLevel
} from '@/components/native-chat/session/options/controls/native-chat-effort-levels'

export function nextEffortLevel(
  levels: readonly string[],
  current: string | undefined
): string | undefined {
  const distinct = [...new Set(levels)]
  if (distinct.length < 2) {
    return undefined
  }
  const index = current === undefined ? -1 : distinct.indexOf(current)
  return distinct[(index + 1) % distinct.length]
}

export type EffortCycleStep = { type: 'none' } | { type: 'hold' } | { type: 'set'; value: string }

export function effortCycleStep(
  choices: readonly SessionOptionSelectChoice[],
  currentValue: string | undefined
): EffortCycleStep {
  const { stops } = effortSliderLevels(choices)
  const levels = stops.map((stop) => stop.value)
  const defaultStop = stops.find(isDefaultEffortLevel)?.value
  const current = currentValue ?? defaultStop
  const next = nextEffortLevel(levels, current)
  if (next === undefined) {
    return { type: 'none' }
  }
  if (current === ULTRACODE_EFFORT || current === ARGUMENTS_EFFORT) {
    return { type: 'hold' }
  }
  return { type: 'set', value: next }
}
