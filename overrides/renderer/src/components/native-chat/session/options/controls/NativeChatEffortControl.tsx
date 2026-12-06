import { useState } from 'react'
import { Zap } from 'lucide-react'
import { cn } from '@/lib/class-names'
import { Toggle } from '@/components/ui/toggle'
import { ToggleGroup, ToggleGroupItem } from '@/components/ui/toggle-group'
import { CONTROL_HEIGHT, FOCUS_RING_CLASS } from '@/components/ui/flat-surface-classes'
import {
  isReadOnlySessionOptionValue,
  type SessionOptionDescriptor
} from '@shared/native-chat/input/native-chat-session-options'
import {
  nativeChatSessionChoiceLabel,
  nativeChatSessionChoiceShortLabel,
  nativeChatSessionOptionLabel
} from '@shared/native-chat/input/session-options/native-chat-session-option-labels'
import { sayNativeChatSessionOptionTranslated as say } from '@/components/native-chat/session/options/controls/native-chat-session-option-labels-text'
import { NativeChatSessionOptionWriteGroup } from '@/components/native-chat/session/options/controls/NativeChatSessionOptionWriteGroup'
import { TEXT_ACTION_DEFAULT_MODEL } from '@shared/agent-launch/picker/agent-launch-picker-text-action'
import {
  effortLevelUnderUltracode,
  effortSliderLevels,
  ULTRACODE_EFFORT
} from '@/components/native-chat/session/options/controls/native-chat-effort-levels'

const EFFORT_TRACK_CLASS = cn(
  CONTROL_HEIGHT.sm,
  'flex w-full min-w-0 flex-1 items-stretch rounded-lg bg-surface-filled p-0.5'
)

const EFFORT_SEGMENT_CLASS = cn(
  FOCUS_RING_CLASS,
  'h-full min-w-0 flex-auto shrink rounded-md px-1.5 text-[12px] font-normal text-foreground-tertiary shadow-none transition-colors hover:bg-surface-hover hover:text-foreground data-[state=on]:bg-segment-selected data-[state=on]:font-medium data-[state=on]:text-foreground'
)

const EFFORT_CHIP_CLASS = cn(
  CONTROL_HEIGHT.sm,
  FOCUS_RING_CLASS,
  'min-w-0 shrink-0 gap-1 rounded-lg border-0 bg-transparent px-2.5 text-[12px] font-medium text-foreground-tertiary shadow-none transition-colors hover:bg-surface-hover hover:text-foreground data-[state=on]:bg-surface-selected data-[state=on]:text-foreground'
)

const EFFORT_MODE_STATE_CLASS = cn(
  CONTROL_HEIGHT.sm,
  'inline-flex shrink-0 items-center rounded-lg bg-surface-selected px-2.5 text-[12px] font-medium whitespace-nowrap text-foreground'
)

const noEffortReason = (): string => say('noEffortLevels')

function EmptyEffortTrack({
  reason,
  className
}: {
  reason: string
  className?: string
}): React.JSX.Element {
  return (
    <div
      role="radiogroup"
      aria-label={say('effort')}
      aria-disabled
      title={reason}
      className={cn(EFFORT_TRACK_CLASS, 'items-center px-2.5', className)}
    >
      <span className="truncate text-[12px] text-foreground-quaternary">{reason}</span>
    </div>
  )
}

export function NativeChatNoEffortSlider({ className }: { className?: string }): React.JSX.Element {
  return <EmptyEffortTrack reason={noEffortReason()} className={className} />
}

export function NativeChatEffortChipPlaceholder({
  kind,
  className
}: {
  kind: 'fast' | 'ultracode'
  className?: string
}): React.JSX.Element {
  return (
    <span className={cn('invisible inline-flex', className)}>
      {kind === 'fast' ? (
        <Toggle variant="chip" size="xs" disabled tabIndex={-1}>
          <Zap className="size-3" />
          {say('fast')}
        </Toggle>
      ) : (
        <Toggle disabled tabIndex={-1} className={EFFORT_CHIP_CLASS}>
          {say('ultracode')}
        </Toggle>
      )}
    </span>
  )
}

export function NativeChatEffortControl({
  descriptor,
  gone,
  busy,
  reason,
  part,
  onSet
}: {
  descriptor: SessionOptionDescriptor
  gone: boolean
  busy: boolean
  reason: string | null
  part: 'slider' | 'ultracode'
  onSet: (value: string) => void
}): React.JSX.Element | null {
  const choices = descriptor.kind.type === 'select' ? descriptor.kind.choices : []
  const current =
    descriptor.kind.type === 'select' && !gone ? descriptor.kind.currentValue : undefined
  const { stops, ultracode } = effortSliderLevels(choices)
  const ultracodeOn = current === ULTRACODE_EFFORT
  const [remembered, setRemembered] = useState(current)
  if (current !== undefined && !ultracodeOn && current !== remembered) {
    setRemembered(current)
  }
  const off = gone || !descriptor.settable || isReadOnlySessionOptionValue(descriptor)
  const level = ultracodeOn
    ? effortLevelUnderUltracode(stops, remembered)
    : (current ?? stops.find((stop) => stop.value === TEXT_ACTION_DEFAULT_MODEL)?.value)
  const modeChoice = ultracodeOn
    ? undefined
    : choices.find((choice) => choice.value === current && !stops.includes(choice))

  if (part === 'ultracode') {
    return ultracode ? (
      <NativeChatSessionOptionWriteGroup busy={busy}>
        <Toggle
          pressed={ultracodeOn}
          disabled={off}
          className={EFFORT_CHIP_CLASS}
          onPressedChange={(pressed) => {
            if (busy) {
              return
            }
            const next = pressed ? ULTRACODE_EFFORT : effortLevelUnderUltracode(stops, remembered)
            if (next) {
              onSet(next)
            }
          }}
        >
          {nativeChatSessionChoiceLabel(ultracode, say, descriptor.id)}
        </Toggle>
      </NativeChatSessionOptionWriteGroup>
    ) : null
  }

  return (
    <NativeChatSessionOptionWriteGroup
      busy={busy}
      className="flex min-w-0 flex-1 items-center gap-1.5"
    >
      {gone || stops.length === 0 ? (
        <EmptyEffortTrack reason={reason ?? noEffortReason()} />
      ) : (
        <ToggleGroup
          type="single"
          spacing={0.5}
          aria-label={nativeChatSessionOptionLabel(descriptor, say)}
          value={level ?? ''}
          disabled={off}
          onValueChange={(value) => {
            const pressed = value || level
            if (busy || !pressed || (pressed === current && !ultracodeOn)) {
              return
            }
            onSet(pressed)
          }}
          className={cn(EFFORT_TRACK_CLASS, ultracodeOn && !off && 'opacity-50')}
        >
          {stops.map((stop) => (
            <ToggleGroupItem
              key={stop.value}
              value={stop.value}
              aria-label={nativeChatSessionChoiceLabel(stop, say, descriptor.id)}
              className={EFFORT_SEGMENT_CLASS}
            >
              {nativeChatSessionChoiceShortLabel(stop, say, descriptor.id)}
            </ToggleGroupItem>
          ))}
        </ToggleGroup>
      )}
      {modeChoice ? (
        <span data-state="on" className={EFFORT_MODE_STATE_CLASS}>
          {nativeChatSessionChoiceLabel(modeChoice, say, descriptor.id)}
        </span>
      ) : null}
    </NativeChatSessionOptionWriteGroup>
  )
}
