import { memo, useContext } from 'react'
import { ArrowUp, CircleStop, CornerDownRight, ListEnd, Loader2, Save, Square } from 'lucide-react'
import { NativeChatComposerDraftNotSavedIcon } from '@/components/native-chat/drafts/NativeChatComposerDraftNotSavedIcon'
import { NativeChatRoomContext } from '@/components/native-chat/native-chat-room-context'
import { Button } from '@/components/ui/button'
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip'
import { useTranslate } from '@/i18n/use-translate'
import { getScreenSubmitShortcutLabel } from '@/lib/keyboard/screen-submit-shortcut'
import { useUiLanguageRevision } from '@/i18n/use-ui-language-revision'
import type { NativeChatFollowUpBehavior } from '@shared/native-chat/input/composer/native-chat-follow-up-behavior'
import type {
  SessionOptionDescriptor,
  SessionOptionsSurface
} from '@shared/native-chat/input/native-chat-session-options'
import {
  NativeChatComposerPlanChip,
  useNativeChatPlanMode
} from '@/components/native-chat/composer/controls/NativeChatComposerPlanChip'
import {
  NativeChatComposerToolbar,
  type NativeChatComposerControl
} from '@/components/native-chat/composer/controls/NativeChatComposerToolbar'
import { NativeChatSessionOptionPickers } from '@/components/native-chat/session/options/controls/NativeChatSessionOptionPickers'
import type { NativeChatHarnessSwitchControl } from '@/components/native-chat/session/options/structured/use-native-chat-harness-switch'
import { NativeChatComposerPermissionPicker } from '@/components/native-chat/session/options/controls/NativeChatPermissionModePicker'
import { NativeChatPillPermissionPicker } from '@/components/native-chat/composer/controls/NativeChatPillPermissionPicker'
import { NativeChatComposerGoalChip } from '@/components/native-chat/composer/controls/NativeChatComposerGoalChip'
import { NativeChatComposerPrimaryButton } from '@/components/native-chat/composer/controls/NativeChatComposerPrimaryButton'
import { NativeChatAttachButton } from '@/components/native-chat/composer/controls/NativeChatAttachButton'
import { NativeChatDictationButton } from '@/components/native-chat/composer/controls/NativeChatDictationButton'
import { NativeChatComposerAccountChip } from '@/components/native-chat/composer/controls/NativeChatComposerAccountChip'
import type { NativeChatOptionPickerRequest } from '@/components/native-chat/session/options/controls/native-chat-option-picker-request'
import type { NativeChatSteerChordPreview } from '@shared/native-chat/input/composer/use-native-chat-steer-chord-preview'

export type NativeChatComposerActionsProps = {
  editSession?: { cancel: () => void; saveBlockedReason?: string }
  attachDisabled: boolean
  dictationDisabled: boolean
  sendDisabled: boolean
  saveReasonId?: string
  sendBlockedReason?: string | null
  sendPending?: boolean
  draftNotSaved?: boolean
  isWorking: boolean
  hasDraft?: boolean
  alternateSend?: NativeChatFollowUpBehavior
  isStopping?: boolean
  isDictating: boolean
  isDictationHoldMode: boolean
  onAttach: () => void
  onDictationToggle: () => void
  onDictationHoldStart: () => void
  onDictationHoldEnd: () => void
  onSend: () => void
  steerPreview?: NativeChatSteerChordPreview | null
  steerInterrupts?: boolean
  onSteerPreview?: () => void
  onStop?: () => void
  sessionOptionsSurface: SessionOptionsSurface | null
  sessionOptionsSnapshot: SessionOptionDescriptor[]
  sessionOptionsPickerRequest?: NativeChatOptionPickerRequest | null
  harnessSwitch?: NativeChatHarnessSwitchControl | null
  focusComposer?: () => void
  onExitGoalMode?: () => void
  agent?: string
  launchPrompt?: boolean
}

const PILL_ATTACH_CLASSES =
  'inline-flex [&>button]:rounded-full [&>button]:bg-surface-filled [&>button:hover]:bg-(--surface-filled-hover) [&>button:active]:bg-(--surface-filled-pressed)'

const PILL_ROUND_CLASSES = 'inline-flex [&>button]:rounded-full'

export const NativeChatComposerActions = memo(function NativeChatComposerActions({
  editSession,
  attachDisabled,
  dictationDisabled,
  sendDisabled,
  saveReasonId,
  sendBlockedReason,
  sendPending = false,
  draftNotSaved,
  isWorking,
  hasDraft = false,
  alternateSend,
  isStopping = false,
  isDictating,
  isDictationHoldMode,
  onAttach,
  onDictationToggle,
  onDictationHoldStart,
  onDictationHoldEnd,
  onSend,
  steerPreview = null,
  steerInterrupts = false,
  onSteerPreview,
  onStop,
  sessionOptionsSurface,
  sessionOptionsSnapshot,
  sessionOptionsPickerRequest,
  harnessSwitch,
  onExitGoalMode,
  focusComposer,
  agent,
  launchPrompt = false
}: NativeChatComposerActionsProps): React.JSX.Element {
  const t = useTranslate()
  useUiLanguageRevision()
  const saveReason =
    editSession && sendDisabled && saveReasonId ? editSession.saveBlockedReason : undefined
  const roomReplies = useContext(NativeChatRoomContext)?.replies
  const mode = useNativeChatPlanMode({
    surface: sessionOptionsSurface,
    snapshot: sessionOptionsSnapshot,
    focusComposer
  })
  const stops = isWorking && !hasDraft
  const handleCriticalAction = (event: React.MouseEvent<HTMLButtonElement>): void => {
    if (event.detail > 1) {
      return
    }
    if (stops) {
      onStop?.()
    } else {
      onSend()
    }
  }
  const sendReason = stops ? null : (sendBlockedReason ?? null)
  const sendHint =
    sendReason ??
    (!stops && alternateSend
      ? alternateSend === 'steer'
        ? steerInterrupts
          ? t(
              'components.native-chat.composer.alternateInterruptHint',
              '{{shortcut}} to interrupt & send',
              {
                shortcut: getScreenSubmitShortcutLabel()
              }
            )
          : t('components.native-chat.composer.alternateSteerHint', '{{shortcut}} to steer', {
              shortcut: getScreenSubmitShortcutLabel()
            })
        : t('components.native-chat.composer.alternateQueueHint', '{{shortcut}} to queue', {
            shortcut: getScreenSubmitShortcutLabel()
          })
      : null)
  const interruptsPreview =
    steerInterrupts && isWorking && (steerPreview === 'steer' || steerPreview === 'steer-queued')
  const steerPreviewLabel =
    steerPreview === 'queue'
      ? t('components.native-chat.composer.previewQueue', 'Queue')
      : interruptsPreview
        ? t('components.native-chat.queuedMessages.interrupt', 'Interrupt & send')
        : steerPreview === 'steer'
          ? t('components.native-chat.composer.previewSteer', 'Steer')
          : t('components.native-chat.composer.previewSteerQueued', 'Steer queued')
  const pill = !editSession
  const sendButton = editSession ? (
    <Button
      type="button"
      size="sm"
      aria-label={t('components.native-chat.queuedMessages.save', 'Save')}
      aria-describedby={saveReason ? saveReasonId : undefined}
      className="group-data-[terminal=true]/toolbar:size-8 pointer-coarse:group-data-[terminal=true]/toolbar:size-10"
      disabled={sendDisabled}
      onMouseDown={(event) => event.preventDefault()}
      onClick={handleCriticalAction}
    >
      <span data-composer-primary-label>
        {t('components.native-chat.queuedMessages.save', 'Save')}
      </span>
      <span data-composer-primary-icon aria-hidden="true" className="hidden">
        <Save className="size-4" />
      </span>
    </Button>
  ) : (
    <NativeChatComposerPrimaryButton
      data-native-chat-critical-action={stops ? 'stop' : undefined}
      data-composer-send={stops ? undefined : ''}
      data-composer-primary=""
      size="compact"
      focusComposer={focusComposer}
      aria-label={
        stops
          ? isStopping
            ? t('components.native-chat.status.stopping', 'Stopping…')
            : t('components.native-chat.stop', 'Stop the agent')
          : (sendReason ?? t('components.native-chat.composer.send', 'Send'))
      }
      disabled={sendDisabled || (stops && isStopping)}
      onClick={handleCriticalAction}
      variant={stops ? 'secondary' : 'default'}
    >
      {stops ? (
        <Square className="size-3 fill-current" />
      ) : sendPending ? (
        <Loader2 className="size-4 animate-spin" />
      ) : (
        <ArrowUp className="size-4" />
      )}
    </NativeChatComposerPrimaryButton>
  )

  const attach = (
    <span className={pill ? PILL_ATTACH_CLASSES : 'inline-flex'}>
      <NativeChatAttachButton disabled={attachDisabled} onAttach={onAttach} />
    </span>
  )
  const dictation = (
    <span className={pill ? PILL_ROUND_CLASSES : 'inline-flex'}>
      <NativeChatDictationButton
        disabled={dictationDisabled}
        isDictating={isDictating}
        isHoldMode={isDictationHoldMode}
        onToggle={onDictationToggle}
        onHoldStart={onDictationHoldStart}
        onHoldEnd={onDictationHoldEnd}
      />
    </span>
  )
  if (launchPrompt) {
    return (
      <div className="flex w-full items-center justify-between text-muted-foreground">
        <NativeChatAttachButton disabled={attachDisabled} onAttach={onAttach} />
        <NativeChatDictationButton
          disabled={dictationDisabled}
          isDictating={isDictating}
          isHoldMode={isDictationHoldMode}
          onToggle={onDictationToggle}
          onHoldStart={onDictationHoldStart}
          onHoldEnd={onDictationHoldEnd}
        />
      </div>
    )
  }

  const left: NativeChatComposerControl[] = [
    { id: 'attach', priority: 6, content: attach },
    ...(roomReplies ? [{ id: 'room-replies', priority: 6, content: roomReplies }] : []),
    {
      id: 'permissions',
      priority: 5,
      content: pill ? (
        <NativeChatPillPermissionPicker
          surface={sessionOptionsSurface}
          snapshot={sessionOptionsSnapshot}
          {...(agent ? { agent } : {})}
        />
      ) : (
        <NativeChatComposerPermissionPicker
          surface={sessionOptionsSurface}
          snapshot={sessionOptionsSnapshot}
          {...(agent ? { agent } : {})}
        />
      )
    },
    ...(mode
      ? [
          {
            id: 'plan',
            priority: 4,
            content: <NativeChatComposerPlanChip control={mode} />,
            overflow: (close: () => void) => (
              <NativeChatComposerPlanChip control={mode} onExit={close} />
            )
          }
        ]
      : []),
    ...(onExitGoalMode
      ? [
          {
            id: 'goal',
            priority: 4,
            content: <NativeChatComposerGoalChip onExit={onExitGoalMode} />,
            overflow: (close: () => void) => (
              <NativeChatComposerGoalChip
                onExit={() => {
                  onExitGoalMode()
                  close()
                }}
              />
            )
          }
        ]
      : [])
  ]
  const right: NativeChatComposerControl[] = [
    ...(pill
      ? [
          {
            id: 'account',
            priority: 1,
            content: (
              <NativeChatComposerAccountChip
                focusComposer={focusComposer}
                {...(agent ? { agent } : {})}
              />
            )
          }
        ]
      : []),
    {
      id: 'model',
      content: (
        <NativeChatSessionOptionPickers
          surface={sessionOptionsSurface}
          snapshot={sessionOptionsSnapshot}
          isWorking={isWorking}
          pickerRequest={sessionOptionsPickerRequest}
          harnessSwitch={harnessSwitch}
          focusComposer={focusComposer}
          {...(agent ? { agent } : {})}
        />
      )
    },
    { id: 'dictation', priority: 2, content: dictation },
    ...(draftNotSaved
      ? [{ id: 'draft', priority: 1, content: <NativeChatComposerDraftNotSavedIcon shown /> }]
      : []),
    ...(editSession
      ? [
          {
            id: 'cancel',
            priority: 3,
            content: (
              <Button type="button" variant="ghost" size="sm" onClick={editSession.cancel}>
                {t('common.cancel', 'Cancel')}
              </Button>
            )
          }
        ]
      : [])
  ]
  const toolbar = (
    <NativeChatComposerToolbar
      left={left}
      focusComposer={focusComposer}
      right={right}
      primary={
        steerPreview && !editSession && (steerPreview === 'steer-queued' || !sendDisabled) ? (
          <NativeChatComposerPrimaryButton
            data-native-chat-steer-preview={steerPreview}
            data-composer-primary=""
            size="compact"
            aria-label={steerPreviewLabel}
            onClick={(event) => {
              if (event.detail <= 1) {
                onSteerPreview?.()
              }
            }}
          >
            {steerPreview === 'queue' ? (
              <ListEnd className="size-4" />
            ) : interruptsPreview ? (
              <CircleStop className="size-4" />
            ) : (
              <CornerDownRight className="size-4" />
            )}
          </NativeChatComposerPrimaryButton>
        ) : sendHint ? (
          <Tooltip>
            <TooltipTrigger asChild>
              <span className="inline-flex">{sendButton}</span>
            </TooltipTrigger>
            <TooltipContent side="top" sideOffset={4}>
              {sendHint}
            </TooltipContent>
          </Tooltip>
        ) : (
          sendButton
        )
      }
    />
  )
  if (!saveReason) {
    return toolbar
  }
  return (
    <>
      <p id={saveReasonId} className="w-full text-right text-xs text-muted-foreground">
        {saveReason}
      </p>
      {toolbar}
    </>
  )
})
