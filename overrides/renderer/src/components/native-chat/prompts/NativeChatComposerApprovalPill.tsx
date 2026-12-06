import { useContext, useId, useRef } from 'react'
import { ShieldQuestion, X } from 'lucide-react'
import { SecuritySurface } from '@/components/ui/security-surface'
import { cn } from '@/lib/class-names'
import { useTranslate } from '@/i18n/use-translate'
import {
  PROMPT_CARD_FOCUS_TARGET_SELECTOR,
  useNativeChatPromptCardFocus
} from '@/components/native-chat/prompts/use-native-chat-prompt-card-focus'
import { useNativeChatDockRefit } from '@/components/native-chat/pane/dock/use-native-chat-dock-fit'
import { NativeChatInSubagentSheet } from '@/components/native-chat/subagents/native-chat-subagent-sheet-context'
import {
  composerApprovalButtonRole,
  type ComposerApprovalNote,
  type ComposerApprovalView
} from '@/components/native-chat/prompts/composer-approval-view'

const PILL_BUTTON_CLASSES =
  'inline-flex h-7 items-center rounded-full px-3 text-xs font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:pointer-events-none disabled:opacity-50'

const BUTTON_ROLE_CLASSES = {
  ghost: 'text-muted-foreground hover:bg-surface-hover hover:text-foreground',
  primary: 'bg-composer-send text-background hover:bg-composer-send/90'
} as const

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
              data-composer-approval-pill=""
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
              className="flex min-h-0 w-full flex-1 flex-col overflow-hidden rounded-[26px] border border-chat-composer-border bg-chat-composer-surface backdrop-blur-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            >
              <div
                data-native-chat-dock-pinned=""
                className="flex shrink-0 items-start gap-2 pt-4 pr-3 pl-4"
              >
                <ShieldQuestion
                  aria-hidden
                  className="mt-[3px] size-4 shrink-0 text-(--chat-state-approval)"
                />
                <p
                  data-composer-approval-question=""
                  className="min-w-0 flex-1 break-words text-[14px] leading-[22px] font-medium text-foreground line-clamp-2"
                >
                  {view.question}
                </p>
                <button
                  type="button"
                  onClick={onCancel}
                  aria-label={t('components.native-chat.approval.cancel', 'Cancel')}
                  className="flex size-7 shrink-0 items-center justify-center rounded-full text-foreground-quaternary transition-colors hover:bg-surface-hover hover:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                >
                  <X className="size-3.5" />
                </button>
              </div>
              {hasContent ? (
                <div
                  id={contentId}
                  data-native-chat-approval-content="true"
                  data-native-chat-dock-floor-lines={2}
                  tabIndex={0}
                  className="mt-1.5 max-h-72 min-h-0 shrink space-y-1.5 overflow-auto px-4 pl-10 text-xs text-foreground-tertiary scrollbar-sleek focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring"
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
                {view.options.map((option, index) => {
                  const role = composerApprovalButtonRole(view, index)
                  return (
                    <button
                      key={`${option.send}-${index}`}
                      type="button"
                      data-composer-approval-role={role}
                      data-native-chat-prompt-card-focus-target={role === 'primary' || undefined}
                      aria-describedby={role === 'primary' && hasContent ? contentId : undefined}
                      disabled={isSubmitting}
                      onClick={() => onChoose(option.send)}
                      className={cn(PILL_BUTTON_CLASSES, BUTTON_ROLE_CLASSES[role])}
                    >
                      {option.label}
                    </button>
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
