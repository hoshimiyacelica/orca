import type { ChatApproval } from '@shared/native-chat/input/native-chat-interactive-prompt'
import { approvalBlockedPathToShow } from '@shared/agent-session/requests/prompts/agent-session-approval-blocked-path'
import { readShellApprovalDetail } from '@shared/agent-session/requests/prompts/agent-session-approval-shell-detail'

type ApprovalOption = ChatApproval['options'][number]

export type ComposerApprovalNote = Readonly<{
  kind: 'description' | 'reason' | 'neededPath' | 'otherArguments'
  text: string
}>

export type ComposerApprovalView = Readonly<{
  question: string
  command?: string
  notes: readonly ComposerApprovalNote[]
  options: ChatApproval['options']
}>

export type ComposerApprovalButtonRole = 'ghost' | 'primary'

export function approvalFitsComposerPill(approval: ChatApproval): boolean {
  return (
    approval.startupDialog === undefined &&
    approval.neutralOptions === undefined &&
    approval.subject === undefined &&
    approval.options.some((option) => !option.declines)
  )
}

function pillOptionOrder(options: readonly ApprovalOption[]): ApprovalOption[] {
  const primary = options.find((option) => !option.declines)
  const declining = options.filter((option) => option.declines)
  const others = options.filter((option) => !option.declines && option !== primary)
  return primary ? [...declining, ...others, primary] : [...declining, ...others]
}

export function composerApprovalButtonRole(
  view: ComposerApprovalView,
  index: number
): ComposerApprovalButtonRole {
  return index === view.options.length - 1 ? 'primary' : 'ghost'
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
