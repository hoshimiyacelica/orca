import { useMemo, type ComponentProps } from 'react'
import { NativeChatStructuredPromptCard as UpstreamNativeChatStructuredPromptCard } from '@upstream/components/native-chat/prompts/NativeChatStructuredPromptCard'
import { chatApprovalFromJournal } from '@shared/native-chat/input/native-chat-interactive-prompt'
import {
  NativeChatDockDetachedCardSlot,
  useNativeChatDockJoinedCard
} from '@/components/native-chat/pane/dock/native-chat-dock-joined-card'
import { composerApprovalView } from '@/components/native-chat/prompts/composer-approval-view'
import { NativeChatComposerApprovalPill } from '@/components/native-chat/prompts/NativeChatComposerApprovalPill'

type NativeChatStructuredPromptCardProps = ComponentProps<
  typeof UpstreamNativeChatStructuredPromptCard
>

export function NativeChatStructuredPromptCard(
  props: NativeChatStructuredPromptCardProps
): React.JSX.Element | null {
  const { prompt, promptResponse, onCancel, shouldFocus } = props
  const approvalBody = prompt?.body.kind === 'approval' ? prompt.body : null
  const view = useMemo(
    () => (approvalBody ? composerApprovalView(chatApprovalFromJournal(approvalBody)) : null),
    [approvalBody]
  )
  if (prompt === null || view === null) {
    return <UpstreamNativeChatStructuredPromptCard {...props} />
  }
  return (
    <ComposerApprovalPillSlot
      view={view}
      onChoose={(optionId) => void promptResponse.respond(prompt, { kind: 'option', optionId })}
      isSubmitting={promptResponse.holds(prompt)}
      onCancel={onCancel}
      shouldFocus={shouldFocus}
    />
  )
}

function ComposerApprovalPillSlot(
  props: ComponentProps<typeof NativeChatComposerApprovalPill>
): React.JSX.Element {
  const joined = useNativeChatDockJoinedCard('prompt')
  return (
    <>
      <NativeChatDockDetachedCardSlot card={joined} />
      <NativeChatComposerApprovalPill {...props} />
    </>
  )
}
