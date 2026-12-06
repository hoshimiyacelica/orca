import { useCallback, useId, useLayoutEffect, useMemo, useRef } from 'react'
import { flushSync } from 'react-dom'
import { NativeChatPromptEditor } from '@/components/native-chat/composer/editor/NativeChatPromptEditor'
import { notifyNativeChatComposerState } from '@/components/native-chat/composer/focus/native-chat-composer-mount'
import type { NativeChatComposerInput } from '@/components/native-chat/composer/editor/native-chat-composer-input'
import { cn } from '@/lib/class-names'
import { NativeChatComposerMenus } from '@/components/native-chat/composer/pickers/NativeChatComposerMenus'
import { NativeChatComposerActions } from '@/components/native-chat/composer/controls/NativeChatComposerActions'
import { NativeChatComposerNotices } from '@/components/native-chat/composer/controls/NativeChatComposerNotices'
import { NativeChatReplyStrip } from '@/components/native-chat/composer/reply/NativeChatReplyStrip'
import { NativeChatImageAttachmentPreview } from '@/components/native-chat/attachments/chips/NativeChatImageAttachmentPreview'
import { useNativeChatComposerDraftUnsaved } from '@/components/native-chat/drafts/use-native-chat-draft-unsaved'
import { useNativeChatComposerGlow } from '@/components/native-chat/native-chat-composer-glow'
import { nativeChatComposerPlaceholder } from '@/components/native-chat/composer/controls/native-chat-composer-placeholder'
import { useTranslate } from '@/i18n/use-translate'
import { useLatestHandler } from '@/lib/use-latest-handler'
import type { NativeChatComposerFieldProps } from '@/components/native-chat/native-chat-composer-field-props'
import { imeComposedSegment } from '@/lib/text-input/ime/ime-composed-segment'
import {
  acceptNativeChatPromptSuggestion,
  insertNativeChatPromptSuggestion
} from '@/components/native-chat/composer/editor/native-chat-prompt-suggestion-accept'
import { NativeChatPromptSuggestionBadge } from '@/components/native-chat/composer/editor/NativeChatPromptSuggestionBadge'
import { useNativeChatDockJoinedCard } from '@/components/native-chat/pane/dock/native-chat-dock-joined-card'
import { useNativeChatComposerPillState } from '@/components/native-chat/composer/native-chat-composer-pill-state'
import { useNativeChatEffortShiftTab } from '@/components/native-chat/session/options/controls/use-native-chat-effort-shift-tab'

function noop(): void {}

export type { NativeChatComposerFieldProps } from '@/components/native-chat/native-chat-composer-field-props'

const PILL_SEND_CLASSES =
  '[&_[data-composer-send]]:bg-composer-send [&_[data-composer-send]]:text-background [&_[data-composer-send]:hover]:bg-composer-send/90 [&_[data-composer-send]:disabled]:opacity-40 pointer-coarse:[&_[data-composer-primary]]:size-10'

export function NativeChatComposerField({
  editSession,
  draftScopeKey,
  positionTarget,
  textareaRef,
  draft,
  disabled,
  hasPty,
  canSend,
  placeholderHint,
  idleHint,
  promptSuggestion,
  autocomplete,
  mentionFiles,
  activeSuggestion,
  notices,
  imageAttachments,
  numberImages = false,
  attachmentEnvironmentId,
  sendButtonDisabled,
  sendBlockedReason,
  sendPending = false,
  isWorking,
  hasDraft = false,
  alternateSend,
  isStopping = false,
  afterStop,
  attachDisabled,
  dictationDisabled,
  isDictating,
  isDictationHoldMode,
  imeEnterGesture,
  onDraftChange,
  onTextareaSelect,
  onKeyDown,
  onImeSettled,
  onPaste,
  pickerListboxId,
  onChoosePickerItem,
  onRetrySkills,
  onChooseMentionFile,
  onHoverMentionOption,
  onRemoveImageAttachment,
  onAttach,
  onDictationToggle,
  onDictationHoldStart,
  onDictationHoldEnd,
  onSend,
  steerPreview = null,
  steerInterrupts,
  onSteerPreview,
  onStop,
  sessionOptionsSurface,
  sessionOptionsSnapshot,
  sessionOptionsPickerRequest,
  harnessSwitch,
  goalMode,
  agent,
  launchPrompt,
  workspaceFooter,
  sideChat
}: NativeChatComposerFieldProps): React.JSX.Element {
  const t = useTranslate()
  const { conversationStarted } = useNativeChatComposerPillState()
  const saveReasonId = useId()
  const saveReason = editSession && sendButtonDisabled ? editSession.saveBlockedReason : undefined
  const draftNotSaved = useNativeChatComposerDraftUnsaved(draftScopeKey)
  const glowing = useNativeChatComposerGlow(draftScopeKey)
  const optionCount =
    autocomplete.mode === 'slash'
      ? autocomplete.items.length
      : autocomplete.mode === 'mention'
        ? mentionFiles.files.length
        : 0
  const compositionBaseRef = useRef('')
  const imageRow = useMemo(() => imageAttachments.map(({ id }) => id), [imageAttachments])
  const droppedDraftClearRef = useRef(false)
  const editorDraftRef = useRef<string | null>(null)

  const settleImeValue = (element: NativeChatComposerInput): void => {
    if (droppedDraftClearRef.current) {
      droppedDraftClearRef.current = false
      element.value = imeComposedSegment(compositionBaseRef.current, element.value)
    }
    onImeSettled(element)
  }

  const editorChange = useLatestHandler((input: NativeChatComposerInput) => {
    const value = input.value
    editorDraftRef.current = value
    onDraftChange(value, input)
  })
  const editorSelect = useLatestHandler(onTextareaSelect)
  const suggestion = autocomplete.mode === 'none' ? promptSuggestion : undefined
  const hintSlotFree =
    !launchPrompt && !editSession && !goalMode?.active && placeholderHint == null && !disabled
  const placeholderSuggestion = hintSlotFree ? suggestion : undefined
  const showsIdleHint = hintSlotFree && idleHint != null && suggestion == null
  const cycleEffort = useNativeChatEffortShiftTab({
    surface: sessionOptionsSurface,
    snapshot: sessionOptionsSnapshot,
    isWorking,
    blocked: Boolean(editSession) || Boolean(launchPrompt) || autocomplete.mode !== 'none',
    isComposing: imeEnterGesture.isComposing
  })
  const editorKeyDownCapture = useLatestHandler((event: React.KeyboardEvent<HTMLDivElement>) => {
    if (imeEnterGesture.ownsKeyDown(event) || cycleEffort(event)) {
      return
    }
    if (
      !acceptNativeChatPromptSuggestion(
        event,
        placeholderSuggestion,
        textareaRef.current,
        imeEnterGesture.isComposing
      )
    ) {
      onKeyDown(event)
    }
  })
  const acceptSuggestion = useLatestHandler(() => {
    insertNativeChatPromptSuggestion(
      placeholderSuggestion,
      textareaRef.current,
      imeEnterGesture.isComposing
    )
  })
  const editorBlur = useLatestHandler(() => {
    const compositionWasActive = imeEnterGesture.isComposing()
    imeEnterGesture.reset()
    if (compositionWasActive) {
      settleImeValue(textareaRef.current!)
    }
    notifyNativeChatComposerState()
  })
  const editorCompositionStart = useLatestHandler(() => {
    if (imeEnterGesture.isComposing()) {
      imeEnterGesture.setComposing(false)
      flushSync(() => settleImeValue(textareaRef.current!))
    }
    compositionBaseRef.current = textareaRef.current!.value
    imeEnterGesture.setComposing(true)
  })
  const editorCompositionEnd = useLatestHandler(() => {
    const compositionWasActive = imeEnterGesture.isComposing()
    imeEnterGesture.setComposing(false)
    if (compositionWasActive) {
      settleImeValue(textareaRef.current!)
    }
    notifyNativeChatComposerState()
  })
  const editorPaste = useLatestHandler(onPaste)
  const attach = useLatestHandler(onAttach)
  const dictationToggle = useLatestHandler(onDictationToggle)
  const dictationHoldStart = useLatestHandler(onDictationHoldStart)
  const dictationHoldEnd = useLatestHandler(onDictationHoldEnd)
  const send = useLatestHandler(onSend)
  const runSteerPreview = useLatestHandler(onSteerPreview ?? noop)
  const stop = useLatestHandler(onStop ?? noop)
  const exitGoalMode = useLatestHandler(goalMode?.exit ?? noop)

  useLayoutEffect(() => {
    const textarea = textareaRef.current
    if (!textarea) {
      return
    }
    if (imeEnterGesture.isComposing()) {
      droppedDraftClearRef.current =
        droppedDraftClearRef.current || (draft === '' && textarea.value !== '')
      return
    }
    droppedDraftClearRef.current = false
    if (draft !== editorDraftRef.current && textarea.value !== draft) {
      textarea.value = draft
    }
    editorDraftRef.current = draft
  }, [draft, imeEnterGesture, textareaRef])

  const focusComposer = useCallback(() => textareaRef.current?.focus(), [textareaRef])
  const launch = launchPrompt !== undefined
  const docked = !launch && !editSession
  const card = useRef<HTMLDivElement>(null)
  const joined = useNativeChatDockJoinedCard('composer')
  const joinedCard = docked ? joined : null

  return (
    <div
      data-composer-field={launch ? undefined : ''}
      className={cn(!launch && '@container/composer-field shrink-0', docked && 'bg-chat-pane')}
    >
      <div className={docked ? 'native-chat-composer-gutter pt-2 pb-3' : undefined}>
        <div
          className={cn('relative w-full', docked && 'mx-auto max-w-(--chat-content-max-width)')}
        >
          <NativeChatComposerMenus
            autocomplete={autocomplete}
            mention={mentionFiles}
            activeIndex={activeSuggestion}
            listboxId={pickerListboxId}
            onChooseItem={onChoosePickerItem}
            onRetrySkills={onRetrySkills}
            onChooseMention={onChooseMentionFile}
            onHoverMention={onHoverMentionOption}
          />
          <NativeChatComposerNotices
            notices={notices.map((notice) =>
              notice.onDismiss
                ? {
                    ...notice,
                    onDismiss: () => {
                      notice.onDismiss?.()
                      textareaRef.current?.focus()
                    }
                  }
                : notice
            )}
            className="mb-1.5"
          />
          {joinedCard}
          <div
            ref={card}
            data-native-chat-dock-pinned={launch ? undefined : ''}
            data-composer-pill={docked ? '' : undefined}
            className={cn(
              'group/composer border',
              docked
                ? '@container/composer-pill rounded-[26px] border-chat-composer-border bg-chat-composer-surface backdrop-blur-lg'
                : cn('p-1.5 shadow-xs', editSession ? 'rounded-lg' : 'rounded-xl'),
              joinedCard !== null && 'rounded-t-none',
              editSession && 'native-chat-composer-card',
              launch
                ? 'border-foreground/10 bg-background dark:bg-foreground/[0.04]'
                : !docked && 'border-chat-composer-border bg-chat-composer-surface',
              '[contain:paint]',
              glowing && 'native-chat-composer-glow'
            )}
          >
            <NativeChatReplyStrip scopeKey={draftScopeKey} agent={agent} onDone={focusComposer} />
            {imageAttachments.length > 0 ? (
              <div
                className={cn('mb-2 flex flex-wrap gap-2 pt-1.5', docked ? 'px-4 pt-3' : 'px-1')}
              >
                {imageAttachments.map((attachment, index) => (
                  <NativeChatImageAttachmentPreview
                    key={attachment.id}
                    attachment={attachment}
                    hostEnvironmentId={attachmentEnvironmentId}
                    notesScopeKey={draftScopeKey}
                    number={numberImages ? index + 1 : undefined}
                    onRemove={onRemoveImageAttachment}
                  />
                ))}
              </div>
            ) : null}
            <div className="group/suggestion relative">
              <NativeChatPromptEditor
                scopeKey={draftScopeKey}
                positionTarget={positionTarget}
                imageRow={imageRow}
                inputRef={textareaRef}
                isComposing={imeEnterGesture.isComposing}
                initialValue={draft}
                disabled={disabled}
                sideChat={sideChat}
                onChange={editorChange}
                onKeyDownCapture={editorKeyDownCapture}
                onBlur={editorBlur}
                onCompositionStart={editorCompositionStart}
                onCompositionEnd={editorCompositionEnd}
                onPasteCapture={editorPaste}
                onSelect={editorSelect}
                aria-expanded={autocomplete.mode !== 'none'}
                aria-controls={autocomplete.mode !== 'none' ? pickerListboxId : undefined}
                aria-describedby={saveReason ? saveReasonId : undefined}
                aria-activedescendant={
                  optionCount > 0
                    ? `${pickerListboxId}-option-${Math.min(activeSuggestion, optionCount - 1)}`
                    : undefined
                }
                placeholder={
                  launchPrompt
                    ? launchPrompt.placeholder
                    : editSession
                      ? t('components.native-chat.queuedMessages.editMessage', 'Edit message')
                      : goalMode?.active
                        ? t(
                            'components.native-chat.goal.placeholder',
                            'Describe your goal, define measurable outcomes for best results'
                          )
                        : (placeholderHint ??
                          suggestion ??
                          idleHint ??
                          nativeChatComposerPlaceholder(
                            hasPty,
                            canSend,
                            afterStop,
                            t,
                            conversationStarted
                          ))
                }
                className={cn(
                  'w-full bg-transparent outline-none',
                  docked
                    ? 'px-4 pt-4 pb-1 text-[14px] leading-[22px] [&_p.is-editor-empty:only-child]:before:text-foreground-tertiary!'
                    : 'px-2 py-1 text-sm',
                  showsIdleHint && '[&_p.is-editor-empty:only-child]:before:text-chat-hint!',
                  launch
                    ? 'min-h-7 max-h-[calc(6lh+0.5rem)] text-foreground placeholder:text-muted-foreground [&_p.is-editor-empty:only-child]:before:!h-auto [&_p.is-editor-empty:only-child]:before:w-full [&_p.is-editor-empty:only-child]:before:mr-[-100%]'
                    : docked
                      ? 'min-h-[76px] max-h-[calc(8lh+1.25rem)] text-chat-foreground-strong [[data-native-chat-dock-fit~=composer]_[data-native-chat-dock]:has([data-native-chat-question-card])_&]:max-h-[calc(3lh+1.25rem)]'
                      : 'min-h-7 max-h-[calc(8lh+0.5rem)] text-chat-foreground-strong placeholder:text-chat-foreground-faint pointer-coarse:min-h-11',
                  'overflow-y-auto scrollbar-sleek',
                  '[&[contenteditable=false]]:cursor-not-allowed [&[contenteditable=false]]:opacity-50'
                )}
              />
              {placeholderSuggestion ? (
                <NativeChatPromptSuggestionBadge
                  suggestion={placeholderSuggestion}
                  onAccept={acceptSuggestion}
                />
              ) : null}
            </div>
            <div
              className={cn(
                'flex flex-wrap items-center gap-2',
                docked ? cn('min-h-[42px] px-[7px]', PILL_SEND_CLASSES) : 'pt-0.5',
                launch &&
                  !isDictating &&
                  draft === '' &&
                  imageAttachments.length === 0 &&
                  'hidden group-focus-within/composer:flex'
              )}
            >
              <NativeChatComposerActions
                editSession={editSession}
                attachDisabled={attachDisabled}
                dictationDisabled={dictationDisabled}
                sendDisabled={sendButtonDisabled}
                saveReasonId={saveReasonId}
                sendBlockedReason={sendBlockedReason}
                sendPending={sendPending}
                draftNotSaved={draftNotSaved}
                isWorking={isWorking}
                hasDraft={hasDraft}
                alternateSend={alternateSend}
                isStopping={isStopping}
                isDictating={isDictating}
                isDictationHoldMode={isDictationHoldMode}
                onAttach={attach}
                onDictationToggle={dictationToggle}
                onDictationHoldStart={dictationHoldStart}
                onDictationHoldEnd={dictationHoldEnd}
                onSend={send}
                steerPreview={steerPreview}
                steerInterrupts={steerInterrupts}
                onSteerPreview={runSteerPreview}
                onStop={onStop ? stop : undefined}
                sessionOptionsSurface={sessionOptionsSurface}
                sessionOptionsSnapshot={sessionOptionsSnapshot}
                sessionOptionsPickerRequest={sessionOptionsPickerRequest}
                harnessSwitch={harnessSwitch}
                focusComposer={focusComposer}
                onExitGoalMode={goalMode?.active ? exitGoalMode : undefined}
                launchPrompt={launch}
                {...(agent ? { agent } : {})}
              />
            </div>
          </div>
          {workspaceFooter}
        </div>
      </div>
    </div>
  )
}
