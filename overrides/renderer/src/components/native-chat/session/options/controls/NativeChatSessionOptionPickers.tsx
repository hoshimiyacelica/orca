import { memo, useEffect, useRef, useState } from 'react'
import { Button } from '@/components/ui/button'
import { Popover, PopoverContent } from '@/components/ui/popover'
import { translate } from '@/i18n/i18n'
import { useTranslate, type Translate } from '@/i18n/use-translate'
import { useUiLanguageRevision } from '@/i18n/use-ui-language-revision'
import { sortNativeChatSessionOptions } from '@shared/native-chat/input/session-options/native-chat-session-option-snapshot'
import {
  sessionOptionDispatchUnconfirmed,
  type SessionOptionDescriptor,
  type SessionOptionsCliUpdate,
  type SessionOptionsSurface,
  type SessionOptionValue
} from '@shared/native-chat/input/native-chat-session-options'
import {
  nativeChatModelPillLabel,
  nativeChatOptionValuesLabel,
  nativeChatOptionsPillTitle,
  nativeChatSessionOptionActionLabel,
  nativeChatSessionChoiceLabel,
  selectedNativeChatChoice,
  nativeChatSessionOptionDisabledReason
} from '@shared/native-chat/input/session-options/native-chat-session-option-labels'
import { sayNativeChatSessionOptionTranslated as say } from '@/components/native-chat/session/options/controls/native-chat-session-option-labels-text'
import type { NativeChatOptionPickerRequest } from '@/components/native-chat/session/options/controls/native-chat-option-picker-request'
import { runSessionOptionSurfaceCall } from '@/components/native-chat/session/options/controls/native-chat-session-option-surface-call'
import { NativeChatModelCombobox } from '@/components/native-chat/session/options/controls/NativeChatModelCombobox'
import { useNativeChatPickerFocusReturn } from '@/components/native-chat/composer/focus/native-chat-picker-focus-return'
import { NativeChatSessionOptionRows } from '@/components/native-chat/session/options/controls/NativeChatSessionOptionRows'
import { NativeChatSessionOptionWriteGroup } from '@/components/native-chat/session/options/controls/NativeChatSessionOptionWriteGroup'
import { NativeChatSessionOptionPickerTrigger } from '@/components/native-chat/session/options/controls/NativeChatSessionOptionPickerTrigger'
import { structuredAgentLabel } from '@/lib/agent-session/launch/structured-agent-session-launch-label'
import { NativeChatHarnessSwitcherPopover } from '@/components/native-chat/session/options/controls/NativeChatHarnessSwitcherPopover'
import { harnessSwitchOptionsLabel } from '@/components/native-chat/session/options/controls/native-chat-harness-switcher-options'
import type { NativeChatHarnessSwitchControl } from '@/components/native-chat/session/options/structured/use-native-chat-harness-switch'
import { isAgentSessionProviderSwitchReleased } from '@shared/agent-session/lifecycle/provider-switch/agent-session-provider-switch-release'
import {
  NO_PENDING_PICKS,
  withPendingValue,
  type PendingPick
} from '@/components/native-chat/session/options/controls/native-chat-session-option-pending-pick'
import { ModelPickerAgentContext } from '@/components/icons/model-picker-agent-context'
import { isTuiAgent } from '@shared/agent-launch/catalog/tui-agent-config'
import { useNativeChatViewGuard } from '@/components/native-chat/pane/ownership/native-chat-view-memory'

export type NativeChatSessionOptionPickersProps = {
  surface: SessionOptionsSurface | null
  snapshot: SessionOptionDescriptor[]
  isWorking: boolean
  pickerRequest?: NativeChatOptionPickerRequest | null
  focusComposer?: () => void
  harnessSwitch?: NativeChatHarnessSwitchControl | null
  defaultOpen?: boolean
  agent?: string
}

function pillAccessibleName(title: string, value: string, t: Translate = translate): string {
  return value === title
    ? title
    : t('components.native-chat.composer.pillAccessibleName', '{{value0}} {{value1}}', {
        value0: title,
        value1: value
      })
}

function SessionOptionPopover(props: {
  demandModelCatalog?: () => void
  cliUpdate?: SessionOptionsCliUpdate
  model: SessionOptionDescriptor
  options: readonly SessionOptionDescriptor[]
  isWorking: boolean
  pendingIds: ReadonlySet<string>
  request: NativeChatOptionPickerRequest | null
  onSet: (descriptor: SessionOptionDescriptor, value: SessionOptionValue) => void
  onAction: (descriptor: SessionOptionDescriptor) => void
  focusComposer?: () => void
  harnessSwitch?: NativeChatHarnessSwitchControl | null
  defaultOpen?: boolean
  agent?: string
}): React.JSX.Element {
  const t = useTranslate()
  const { model, options, pendingIds, demandModelCatalog } = props
  const harnessSwitch = isAgentSessionProviderSwitchReleased() ? props.harnessSwitch : null
  const canOpen =
    Boolean(harnessSwitch) ||
    [model, ...options].some(
      (descriptor) =>
        descriptor.settable &&
        !pendingIds.has(descriptor.id) &&
        (!props.isWorking || descriptor.transport === 'agent-session')
    )
  const [open, setOpen] = useState(Boolean(props.defaultOpen))
  const [seenRequest, setSeenRequest] = useState<NativeChatOptionPickerRequest | null>(null)
  const [requestedOptionId, setRequestedOptionId] = useState<string | null>(null)
  if (props.request !== seenRequest) {
    setSeenRequest(props.request)
    if (props.request && canOpen) {
      setOpen(true)
      setRequestedOptionId(props.request.id === model.id ? null : props.request.id)
    }
  }
  const wasOpen = useRef(false)
  useEffect(() => {
    if (open && !wasOpen.current) {
      demandModelCatalog?.()
    }
    wasOpen.current = open
  }, [open, demandModelCatalog])
  const focusReturn = useNativeChatPickerFocusReturn(props.focusComposer)
  const modelTitle = t('components.native-chat.composer.model', 'Model')
  const liveModelLabel = nativeChatModelPillLabel(model, say)
  const effort = options.find((option) => option.id === 'effort')
  const effortChoice =
    effort && effort.valueSource !== 'unknown' ? selectedNativeChatChoice(effort) : null
  const knownModel = model.valueSource !== 'unknown' && selectedNativeChatChoice(model)
  const pendingSwitch = harnessSwitch?.pendingSwitch ?? null
  const targetSelection = harnessSwitch?.pickedTargetSelection
  const shownAgent = harnessSwitch ? harnessSwitch.selectedAgent : null
  const shownAgentLabel = shownAgent ? structuredAgentLabel(shownAgent) : null
  const modelLabel =
    harnessSwitch?.targetModelLabel ??
    targetSelection?.options?.model ??
    (pendingSwitch ? (pendingSwitch.model ?? shownAgentLabel ?? liveModelLabel) : liveModelLabel)
  const liveOptionsLabel = nativeChatOptionValuesLabel(options, say)
  const optionsLabel = harnessSwitchOptionsLabel(pendingSwitch, liveOptionsLabel, say)
  const baseTooltipLabel = pendingSwitch
    ? [modelLabel, shownAgentLabel !== modelLabel ? shownAgentLabel : null, optionsLabel || null]
        .filter(Boolean)
        .join(' · ')
    : knownModel
      ? [
          modelLabel,
          shownAgentLabel && shownAgentLabel !== modelLabel ? shownAgentLabel : null,
          effortChoice ? nativeChatSessionChoiceLabel(effortChoice, say, 'effort') : null
        ]
          .filter(Boolean)
          .join(' · ')
      : (shownAgentLabel ?? t('components.native-chat.composer.modelAndEffort', 'Model and effort'))
  const pendingSwitchHint = pendingSwitch
    ? t(
        'components.native-chat.harnessSwitch.pendingNextTurn',
        'Switches to {{agent}} for your next message',
        { agent: structuredAgentLabel(pendingSwitch.agent) }
      )
    : null
  const modelName =
    knownModel || pendingSwitch
      ? pillAccessibleName(modelTitle, baseTooltipLabel, t)
      : baseTooltipLabel
  const optionsTitle = nativeChatOptionsPillTitle(options, say)
  const modelReason = nativeChatSessionOptionDisabledReason(model.disabledReason, say)
  const optionsReason =
    options.length > 0 && options.every((descriptor) => !descriptor.settable)
      ? nativeChatSessionOptionDisabledReason(options[0]?.disabledReason, say)
      : null

  const set = (descriptor: SessionOptionDescriptor, value: SessionOptionValue): void => {
    if (pendingIds.has(descriptor.id)) {
      return
    }
    focusReturn.notePick()
    if (
      descriptor.valueSource === 'unknown' ||
      descriptor.valueSource === 'default' ||
      (descriptor.fallbackModel ?? descriptor.kind.currentValue) !== value
    ) {
      props.onSet(descriptor, value)
    }
  }
  const act = (descriptor: SessionOptionDescriptor): void => {
    if (pendingIds.has(descriptor.id)) {
      return
    }
    if (descriptor.action?.type !== 'agent-picker') {
      focusReturn.notePick()
    }
    setOpen(false)
    props.onAction(descriptor)
  }

  const contextAgent = harnessSwitch ? harnessSwitch.activeAgent : props.agent
  return (
    <ModelPickerAgentContext.Provider
      value={contextAgent && isTuiAgent(contextAgent) ? contextAgent : null}
    >
      <Popover open={open} onOpenChange={(next) => setOpen(next && canOpen)}>
        <NativeChatSessionOptionPickerTrigger
          agent={shownAgent ?? props.agent}
          modelId={
            pendingSwitch
              ? pendingSwitch.model
              : (model.fallbackModel ??
                (model.kind.type === 'select' ? model.kind.currentValue : undefined))
          }
          agentLabel={shownAgentLabel}
          modelLabel={modelLabel}
          optionsLabel={optionsLabel}
          tooltipLabel={baseTooltipLabel}
          pendingSwitchHint={pendingSwitchHint}
          accessibleName={
            optionsLabel && !pendingSwitch
              ? `${modelName}, ${pillAccessibleName(optionsTitle, optionsLabel, t)}`
              : modelName
          }
          disabled={!canOpen}
          disabledReason={harnessSwitch ? null : (modelReason ?? optionsReason)}
          dispatched={
            !pendingSwitch &&
            (sessionOptionDispatchUnconfirmed(model) ||
              options.some(sessionOptionDispatchUnconfirmed))
          }
          triggerRef={focusReturn.triggerRef}
          onKeyDown={(event) => {
            if (event.key === 'ArrowDown' && canOpen) {
              event.preventDefault()
              setOpen(true)
            }
          }}
        />
        <PopoverContent
          align="end"
          side="top"
          collisionPadding={8}
          className={
            harnessSwitch
              ? 'flex w-[min(26rem,var(--radix-popover-content-available-width))] max-w-(--radix-popover-content-available-width) flex-col'
              : 'flex w-96 max-w-(--radix-popover-content-available-width) flex-col'
          }
          onOpenAutoFocus={(event) => {
            const content = event.currentTarget
            const optionId = requestedOptionId
            setRequestedOptionId(null)
            if (!(content instanceof HTMLElement)) {
              return
            }
            if (optionId) {
              const row = content.querySelector(`[data-option-id="${CSS.escape(optionId)}"]`)
              const control =
                row?.querySelector<HTMLElement>('[role="slider"]:not([aria-disabled])') ??
                row?.querySelector<HTMLElement>('[aria-checked="true"]:not(:disabled)') ??
                row?.querySelector<HTMLElement>('button:not(:disabled)')
              if (control) {
                event.preventDefault()
                control.focus()
                return
              }
            }
            if (harnessSwitch) {
              const search = content.querySelector<HTMLElement>('[cmdk-input]')
              if (search) {
                event.preventDefault()
                search.focus({ preventScroll: true })
              }
            }
          }}
          onInteractOutside={focusReturn.onInteractOutside}
          onCloseAutoFocus={focusReturn.onCloseAutoFocus}
          onKeyDown={(event) => {
            if (
              event.key === 'Escape' &&
              !(event.target instanceof HTMLInputElement) &&
              event.target instanceof Node &&
              event.currentTarget.contains(event.target)
            ) {
              setOpen(false)
            }
          }}
        >
          {harnessSwitch ? (
            open ? (
              <NativeChatHarnessSwitcherPopover
                harnessSwitch={harnessSwitch}
                model={model}
                modelReason={modelReason}
                options={options}
                pendingIds={pendingIds}
                cliUpdate={props.cliUpdate}
                onSetOption={set}
                onAction={act}
                onClose={() => setOpen(false)}
                onNotePick={focusReturn.notePick}
              />
            ) : null
          ) : (
            <>
              {model.kind.type === 'select' && !model.action ? (
                <NativeChatModelCombobox
                  choices={model.kind.choices}
                  currentValue={model.fallbackModel ?? model.kind.currentValue}
                  readOnly={!model.settable}
                  readOnlyReason={modelReason}
                  busy={pendingIds.has(model.id)}
                  onSelect={(value) => set(model, value)}
                  cliUpdate={props.cliUpdate}
                />
              ) : (
                <NativeChatSessionOptionWriteGroup
                  busy={pendingIds.has(model.id)}
                  className="flex flex-col p-1"
                >
                  {modelReason && !model.settable ? (
                    <div className="px-2 py-1 text-xs text-muted-foreground">{modelReason}</div>
                  ) : null}
                  <Button
                    type="button"
                    variant="ghost"
                    size="xs"
                    disabled={!model.settable}
                    className="w-full justify-start"
                    onClick={() => act(model)}
                  >
                    {nativeChatSessionOptionActionLabel(model, say)}
                  </Button>
                </NativeChatSessionOptionWriteGroup>
              )}
              <NativeChatSessionOptionRows
                options={options}
                shownReason={model.settable ? null : modelReason}
                pendingIds={pendingIds}
                onSet={set}
                onAction={act}
              />
            </>
          )}
        </PopoverContent>
      </Popover>
    </ModelPickerAgentContext.Provider>
  )
}

function NativeChatSessionOptionPickersInner({
  surface,
  snapshot,
  isWorking,
  pickerRequest,
  focusComposer,
  harnessSwitch,
  defaultOpen,
  agent
}: NativeChatSessionOptionPickersProps): React.JSX.Element | null {
  useUiLanguageRevision()
  const [pending, setPending] = useNativeChatViewGuard('session-option-picks', NO_PENDING_PICKS)
  useEffect(() => pickerRequest?.consume(), [pickerRequest])
  const reportedModel = snapshot.find((descriptor) => descriptor.category === 'model')
  if (!surface || !reportedModel) {
    return null
  }
  const model = withPendingValue(reportedModel, pending.get(reportedModel.id) ?? null)
  const options = sortNativeChatSessionOptions(snapshot)
    .filter((descriptor) => descriptor.id !== 'interactionMode')
    .map((descriptor) => withPendingValue(descriptor, pending.get(descriptor.id) ?? null))

  const markPending = (id: string) => (pick: PendingPick | null) => {
    setPending((current) => {
      const next = new Map(current)
      if (pick === null) {
        next.delete(id)
      } else {
        next.set(id, pick)
      }
      return next.size === 0 ? NO_PENDING_PICKS : next
    })
  }

  return (
    <div className="flex min-w-0 items-center text-chat-foreground-faint">
      <SessionOptionPopover
        demandModelCatalog={surface.demandModelCatalog}
        cliUpdate={surface.cliUpdate}
        model={model}
        options={options}
        isWorking={isWorking}
        pendingIds={new Set(pending.keys())}
        request={pickerRequest ?? null}
        harnessSwitch={harnessSwitch}
        defaultOpen={defaultOpen}
        agent={agent}
        onSet={(descriptor, value) =>
          runSessionOptionSurfaceCall(
            { id: descriptor.id, value },
            markPending(descriptor.id),
            () => surface.setOption(descriptor.id, value)
          )
        }
        onAction={(descriptor) =>
          runSessionOptionSurfaceCall({ id: descriptor.id }, markPending(descriptor.id), () =>
            surface.invokeAction(descriptor.id)
          )
        }
        focusComposer={focusComposer}
      />
    </div>
  )
}

export const NativeChatSessionOptionPickers = memo(NativeChatSessionOptionPickersInner)
