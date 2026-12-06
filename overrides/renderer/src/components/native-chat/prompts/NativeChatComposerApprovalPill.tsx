import { useContext, useId, useRef } from 'react'
import { ShieldQuestion, X } from 'lucide-react'
import { SecuritySurface } from '@/components/ui/security-surface'
import { cn } from '@/lib/class-names'
import { Button } from '@/components/ui/button'
import { useTranslate } from '@/i18n/use-translate'
import {
  PROMPT_CARD_FOCUS_TARGET_SELECTOR,
  useNativeChatPromptCardFocus
} from '@/components/native-chat/prompts/use-native-chat-prompt-card-focus'
import { useNativeChatDockRefit } from '@/components/native-chat/pane/dock/use-native-chat-dock-fit'
import { NativeChatInSubagentSheet } from '@/components/native-chat/subagents/native-chat-subagent-sheet-context'
import type {
  ComposerApprovalNote,
  ComposerApprovalView
} from '@/components/native-chat/prompts/composer-approval-view'

function ApprovalNote({ note }: { note: ComposerApprovalNote }): React.JSX.Element {
  const t = useTranslate()
  if (note.kind === 'reason' || note.kind === 'neededPath') {
    return (
      <p className="whitespace-pre-wrap break-words">
        <span className="font-medium text-muted-foreground">
          {note.kind === 'reason'
            ? t('components.native-chat.approval.reason', 'Reason')
            : t('components.native-chat.approval.needsAccess', 'Needs access to')}
          :{' '}
        </span>
        <span className={note.kind === 'neededPath' ? 'font-mono' : undefined}>{note.text}</span>
      </p>
    )
  }
  return (
    <p
      className={cn(
        'whitespace-pre-wrap break-words',
        note.kind === 'otherArguments' && 'font-mono text-chat-code'
      )}
    >
      {note.text}
    </p>
  )
}

export function NativeChatComposerApprovalPill({
  view,
  onChoose,
  onCancel,
  isSubmitting,
  shouldFocus
}: {
  view: ComposerApprovalView
  onChoose: (option: string) => void
  onCancel: () => void
  isSubmitting: boolean
  shouldFocus: boolean
}): React.JSX.Element {
  const t = useTranslate()
  const inSheet = useContext(NativeChatInSubagentSheet)
  const pillRef = useRef<HTMLDivElement>(null)
  const contentId = useId()
  const hasContent = view.command !== undefined || view.notes.length > 0
  useNativeChatPromptCardFocus(pillRef, shouldFocus)
  useNativeChatDockRefit(pillRef, true, [view.command, view.notes])

  return (
    <SecuritySurface>
      <div className="flex min-h-0 shrink flex-col overflow-hidden bg-chat-pane">
        <div
          className={cn(
            'flex h-full min-h-0 max-h-full w-full',
            inSheet ? 'px-[5px] pt-2' : 'px-3 pt-2 pb-3 sm:px-4'
          )}
        >
          <div className="mx-auto flex h-full min-h-0 max-h-full w-full max-w-(--chat-content-max-width)">
            <div
              ref={pillRef}
              data-native-chat-prompt-card-focus={shouldFocus || undefined}
              data-native-chat-approval-card="true"
              data-native-chat-dock-clip=""
              role="group"
              aria-label={view.question}
              tabIndex={-1}
              onKeyDown={(event) => {
                const answer =
                  event.key === 'Tab' && !event.shiftKey && event.target === event.currentTarget
                    ? event.currentTarget.querySelector<HTMLElement>(
                        PROMPT_CARD_FOCUS_TARGET_SELECTOR
                      )
                    : null
                if (answer) {
                  event.preventDefault()
                  answer.focus()
                  return
                }
                if (event.key === 'Escape' && !event.nativeEvent.isComposing) {
                  event.preventDefault()
                  event.stopPropagation()
                  onCancel()
                }
              }}
              className="flex min-h-0 w-full flex-1 flex-col overflow-hidden rounded-[26px] border border-border bg-card focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            >
              <div
                data-native-chat-dock-pinned=""
                className="flex shrink-0 items-start gap-2 pt-4 pr-3 pl-4"
              >
                <ShieldQuestion
                  aria-hidden
                  className="mt-[3px] size-4 shrink-0 text-(--chat-state-approval)"
                />
                <p className="min-w-0 flex-1 break-words text-[14px] leading-[22px] font-medium text-foreground line-clamp-2">
                  {view.question}
                </p>
                <Button
                  type="button"
                  variant="ghost-muted"
                  size="icon-xs-round"
                  onClick={onCancel}
                  aria-label={t('components.native-chat.approval.cancel', 'Cancel')}
                >
                  <X />
                </Button>
              </div>
              {hasContent ? (
                <div
                  id={contentId}
                  data-native-chat-approval-content="true"
                  data-native-chat-dock-floor-lines={2}
                  tabIndex={0}
                  className="mt-1.5 max-h-72 min-h-0 shrink space-y-1.5 overflow-auto px-4 pl-10 text-xs text-muted-foreground scrollbar-sleek focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring"
                >
                  {view.command !== undefined ? (
                    <div
                      data-native-chat-approval-detail="true"
                      data-native-chat-code-content
                      className="whitespace-pre-wrap break-words font-mono text-chat-code text-chat-code-foreground"
                    >
                      {view.command}
                    </div>
                  ) : null}
                  {view.notes.map((note) => (
                    <ApprovalNote key={note.kind} note={note} />
                  ))}
                </div>
              ) : null}
              <div
                data-native-chat-approval-actions="true"
                data-native-chat-dock-pinned=""
                className="flex min-h-[42px] shrink-0 flex-wrap items-center justify-end gap-1 px-[7px] pt-2 pb-[7px]"
              >
                {view.options.map((option) => {
                  const isPrimary = option.role === 'primary'
                  return (
                    <Button
                      key={`${option.send}-${option.sourceIndex}`}
                      type="button"
                      variant={isPrimary ? 'default' : 'ghost-muted'}
                      size="pill"
                      data-native-chat-prompt-card-focus-target={isPrimary || undefined}
                      aria-describedby={isPrimary && hasContent ? contentId : undefined}
                      disabled={isSubmitting}
                      onClick={() => onChoose(option.send)}
                      className={cn(
                        'h-auto max-w-full min-h-7 py-1 text-left whitespace-normal',
                        isPrimary && 'bg-composer-send hover:bg-composer-send/90'
                      )}
                    >
                      {option.label}
                    </Button>
                  )
                })}
              </div>
            </div>
          </div>
        </div>
      </div>
    </SecuritySurface>
  )
}
