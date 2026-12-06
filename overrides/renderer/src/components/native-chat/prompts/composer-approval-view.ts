import type { ChatApproval } from '@shared/native-chat/input/native-chat-interactive-prompt'
import { approvalBlockedPathToShow } from '@shared/agent-session/requests/prompts/agent-session-approval-blocked-path'
import { readShellApprovalDetail } from '@shared/agent-session/requests/prompts/agent-session-approval-shell-detail'

type ApprovalOption = ChatApproval['options'][number]

export type ComposerApprovalNote = Readonly<{
  kind: 'description' | 'reason' | 'neededPath' | 'otherArguments'
  text: string
}>

export type ComposerApprovalOption = ApprovalOption &
  Readonly<{
    role: 'primary' | 'ghost'
    sourceIndex: number
  }>

export type ComposerApprovalView = Readonly<{
  question: string
  command?: string
  notes: readonly ComposerApprovalNote[]
  options: readonly ComposerApprovalOption[]
}>

export function approvalFitsComposerPill(approval: ChatApproval): boolean {
  return (
    approval.startupDialog === undefined &&
    approval.neutralOptions === undefined &&
    approval.subject === undefined &&
    approval.options[0]?.declines !== true &&
    approval.options.some((option) => !option.declines)
  )
}

function pillOptionOrder(options: readonly ApprovalOption[]): ComposerApprovalOption[] {
  const indexed = options.map((option, sourceIndex) => ({ option, sourceIndex }))
  const primary = indexed.find(({ option }) => !option.declines)
  const toOption = (
    { option, sourceIndex }: (typeof indexed)[number],
    role: ComposerApprovalOption['role']
  ): ComposerApprovalOption => ({ ...option, role, sourceIndex })
  return [
    ...indexed.filter(({ option }) => option.declines).map((entry) => toOption(entry, 'ghost')),
    ...indexed
      .filter(({ option, sourceIndex }) => !option.declines && sourceIndex !== primary?.sourceIndex)
      .map((entry) => toOption(entry, 'ghost')),
    ...(primary ? [toOption(primary, 'primary')] : [])
  ]
}

export function composerApprovalView(approval: ChatApproval): ComposerApprovalView | null {
  if (!approvalFitsComposerPill(approval)) {
    return null
  }
  const shell =
    approval.detail === undefined
      ? null
      : readShellApprovalDetail(approval.detail, approval.toolName, approval.description)
  const command = shell?.command ?? approval.detail
  const neededPath = approvalBlockedPathToShow(approval)
  const notes: ComposerApprovalNote[] = [
    ...(approval.description ? [{ kind: 'description' as const, text: approval.description }] : []),
    ...(approval.decisionReason
      ? [{ kind: 'reason' as const, text: approval.decisionReason }]
      : []),
    ...(neededPath ? [{ kind: 'neededPath' as const, text: neededPath }] : []),
    ...(shell?.otherArguments
      ? [{ kind: 'otherArguments' as const, text: shell.otherArguments }]
      : [])
  ]
  return {
    question: approval.title,
    ...(command ? { command } : {}),
    notes,
    options: pillOptionOrder(approval.options)
  }
}
