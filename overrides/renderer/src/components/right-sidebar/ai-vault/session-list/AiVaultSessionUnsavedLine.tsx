import type React from 'react'
import { useTranslate } from '@/i18n/use-translate'
import { joinSentences } from '@shared/text/sentence-joining'
import {
  aiVaultSessionRecoverableSignalCount,
  isAiVaultSessionRecoverableEmpty,
  type AiVaultSession
} from '@shared/ai-vault/contracts/ai-vault-types'

export function SessionUnsavedLine({
  session,
  logAvailable
}: {
  session: AiVaultSession
  logAvailable: boolean
}): React.JSX.Element {
  const t = useTranslate()
  const recoverable = isAiVaultSessionRecoverableEmpty(session)
  return (
    <div
      data-testid="ai-vault-session-unsaved"
      className="flex flex-col gap-0.5 select-text text-xs leading-4 text-foreground-tertiary [overflow-wrap:anywhere]"
    >
      <span className="text-[11px] leading-[14px] text-muted-foreground">
        {t(
          'auto.components.right.sidebar.AiVaultSessionDetails.conversationNotSaved',
          'Conversation not saved'
        )}
      </span>
      <p>
        {joinSentences([
          recoverable
            ? t(
                'auto.components.right.sidebar.AiVaultSessionDetails.recoverableEmptyDetailCount',
                'This session has no saved conversation, but {{count}} recoverable items survive.',
                {
                  count: aiVaultSessionRecoverableSignalCount(session),
                  defaultValue_one:
                    'This session has no saved conversation, but {{count}} recoverable item survives.'
                }
              )
            : t(
                'auto.components.right.sidebar.AiVaultSessionDetails.emptyConversationDetail',
                'This session has no saved conversation and cannot be resumed.'
              ),
          recoverable && logAvailable
            ? t(
                'auto.components.right.sidebar.AiVaultSessionDetails.recoverableEmptyOpenLogHint',
                'Open the log to recover them.'
              )
            : ''
        ])}
      </p>
      {recoverable && session.queuedMessageCount > 0 ? (
        <span>
          {t(
            'auto.components.right.sidebar.AiVaultSessionDetails.queuedMessageCount',
            '{{count}} queued messages',
            {
              count: session.queuedMessageCount,
              defaultValue_one: '{{count}} queued message'
            }
          )}
        </span>
      ) : null}
      {recoverable && session.subagentTranscriptCount > 0 ? (
        <span>
          {t(
            'auto.components.right.sidebar.AiVaultSessionDetails.subagentTranscriptCount',
            '{{count}} subagent transcripts',
            {
              count: session.subagentTranscriptCount,
              defaultValue_one: '{{count}} subagent transcript'
            }
          )}
        </span>
      ) : null}
    </div>
  )
}
