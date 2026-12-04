import {
  orcaChatGroupDeleteReason,
  useOrcaChatDeleteHostReason
} from '@/lib/agent-session/chat-deletion/orca-chat-delete'
import { isAiVaultSessionResumableContent } from '@shared/ai-vault/contracts/ai-vault-types'
import { isBotGroupMemberSession } from '@shared/bots/bot-group'
import { isAntigravityReferenceSession } from '@shared/agent-session/lifecycle/provider-handles/antigravity-session-origin'
import type { AiVaultSubagentResumeActions } from '@/components/right-sidebar/ai-vault/session-list/AiVaultSessionSubagents'
import { SessionSubagentsSection } from '@/components/right-sidebar/ai-vault/session-list/AiVaultSessionSubagents'
import { useCallback } from 'react'
import type React from 'react'
import { ContextMenu, ContextMenuContent, ContextMenuTrigger } from '@/components/ui/context-menu'
import { CONTROL_HEIGHT } from '@/components/ui/flat-surface-classes'
import { cn } from '@/lib/class-names'
import {
  AI_VAULT_SESSION_DRAG_END_EVENT,
  AI_VAULT_SESSION_DRAG_START_EVENT,
  writeAiVaultSessionDragData
} from '@/lib/agent-session/resume/history/ai-vault-session-drag'
import type { AiVaultScope, AiVaultSession } from '@shared/ai-vault/contracts/ai-vault-types'
import type { AiVaultResumeStartup } from '@shared/ai-vault/resume/ai-vault-resume-startup'
import { useTranslate } from '@/i18n/use-translate'
import { SessionActionMenuItems } from '@/components/right-sidebar/ai-vault/session-list/AiVaultSessionActionMenuItems'
import { SessionOpenActions } from '@/components/right-sidebar/ai-vault/session-list/AiVaultSessionOpenActions'
import { SessionAccountLine } from '@/components/right-sidebar/ai-vault/session-list/AiVaultSessionAccountLine'
import { SessionUnsavedLine } from '@/components/right-sidebar/ai-vault/session-list/AiVaultSessionUnsavedLine'
import { resolveSessionResumeTargetActions } from '@/components/right-sidebar/ai-vault/session-list/session-resume-target-actions'
import { SessionRowTrailingActions } from '@/components/right-sidebar/ai-vault/session-list/SessionRowTrailingActions'
import { aiVaultSessionDeleteBlockedReason } from '@/components/right-sidebar/ai-vault/session-actions/ai-vault-session-deletability'
import { useAiVaultSessionDeleteHost } from '@/components/right-sidebar/ai-vault/session-actions/ai-vault-session-delete-action'
import type { AiVaultSessionResumeActions } from '@/components/right-sidebar/ai-vault/session-actions/ai-vault-session-resume'
import type { AiVaultSessionWorktreeInfo } from '@shared/ai-vault/session-display/ai-vault-session-worktree'
import {
  getSessionDetailsId,
  SessionMetadata
} from '@/components/right-sidebar/ai-vault/session-list/ai-vault-session-row-display'
import { SessionTime } from '@/components/right-sidebar/ai-vault/session-list/ai-vault-session-time'
import {
  sessionRowTitle,
  sessionSummaryText
} from '@/components/right-sidebar/ai-vault/session-list/plain-session-text'
import { AgentIcon } from '@/components/agent/icons/AgentIcon'
import { AgentStateDot, type AgentDotState } from '@/components/agent/status/AgentStateDot'
import type { AiVaultSearchHit } from '@shared/ai-vault/search/ai-vault-search-types'
import { AiVaultSearchEvidence } from '@/components/right-sidebar/ai-vault/search/AiVaultSearchEvidence'
import { useAiVaultSessionDisplayTitle } from '@/components/right-sidebar/ai-vault/session-list/use-ai-vault-session-display-title'
import { ForkMarkedName } from '@/components/native-chat/fork/ForkMarkedName'
import type { AiVaultOriginalPaneTarget } from '@/components/right-sidebar/ai-vault/session-actions/ai-vault-original-pane'

const REVEAL_ON_ROW_ACTIVITY_CLASS =
  'can-hover:pointer-events-none can-hover:max-w-0 can-hover:overflow-hidden can-hover:opacity-0 group-hover/session-row:pointer-events-auto group-hover/session-row:max-w-none group-hover/session-row:overflow-visible group-hover/session-row:opacity-100 group-focus-within/session-row:pointer-events-auto group-focus-within/session-row:max-w-none group-focus-within/session-row:overflow-visible group-focus-within/session-row:opacity-100'

const HIDE_ON_ROW_ACTIVITY_CLASS =
  'can-hover:group-hover/session-row:hidden can-hover:group-focus-within/session-row:hidden'

export function VaultSessionRow({
  session,
  liveState,
  resumeStartup,
  realHomeResumeStartup,
  worktreeInfo,
  vaultScope,
  detailsExpanded,
  resumeDisabled,
  resumeHidden,
  onToggleDetails,
  originalPaneTarget,
  onJumpToOriginalPane,
  showJumpToWorktree,
  onJumpToWorktree,
  onResume,
  onContinueInNewSession,
  onResumeInNewChat,
  onResumeInNewCli,
  resumeLabel: defaultResumeLabel,
  resumeActions,
  onResumeInWorktree,
  onResumeInNewTab,
  subagentResume,
  onCopyResume,
  onCopyId,
  onCopyPath,
  onOpenLog,
  onRevealLog,
  onOpenCwd,
  onRevealArtifacts,
  onRequestDelete,
  searchHit,
  sourceHostLabel,
  onPick
}: {
  session: AiVaultSession
  liveState: AgentDotState | null
  resumeStartup: AiVaultResumeStartup
  realHomeResumeStartup: AiVaultResumeStartup
  worktreeInfo: AiVaultSessionWorktreeInfo | null
  vaultScope: AiVaultScope
  detailsExpanded: boolean
  resumeDisabled: boolean
  resumeHidden?: boolean
  onToggleDetails: () => void
  originalPaneTarget?: AiVaultOriginalPaneTarget | null
  onJumpToOriginalPane?: () => void
  showJumpToWorktree: boolean
  onJumpToWorktree?: () => void
  onResume: () => void
  onContinueInNewSession?: () => void
  onResumeInNewChat?: () => void
  onResumeInNewCli?: () => void
  resumeLabel: string
  resumeActions: AiVaultSessionResumeActions
  onResumeInWorktree: () => void
  onResumeInNewTab: () => void
  subagentResume?: AiVaultSubagentResumeActions
  onCopyResume?: () => void
  onCopyId: () => void
  onCopyPath?: () => void
  onOpenLog?: () => void
  onRevealLog?: () => void
  onOpenCwd?: () => void
  onRevealArtifacts?: () => void
  onRequestDelete?: (session: AiVaultSession) => void
  searchHit?: AiVaultSearchHit
  /** The host a search hit came from, set when hits span several hosts. */
  sourceHostLabel?: string
  /** Set in `/resume`'s picker: a click resumes the row, and the row offers no other action. */
  onPick?: () => void
}): React.JSX.Element {
  const t = useTranslate()
  const resumeLabel = isAntigravityReferenceSession(session)
    ? t('aiVault.continueInCli', 'Continue in CLI')
    : defaultResumeLabel
  const updatedAt = session.updatedAt ?? session.modifiedAt
  const { title: rawTitle, forked } = useAiVaultSessionDisplayTitle(session, originalPaneTarget)
  const title = sessionRowTitle(rawTitle)
  const summary = sessionSummaryText(session)
  const hasResumableContent = isAiVaultSessionResumableContent(session)
  const resumeTargets = resolveSessionResumeTargetActions(session, resumeActions)
  const detailsId = getSessionDetailsId(session.id)
  const deleteHost = useAiVaultSessionDeleteHost(session)
  const chatDeleteHostReason = useOrcaChatDeleteHostReason(session.executionHostId)
  const deleteBlockedReason = session.structuredSession
    ? onRequestDelete
      ? isBotGroupMemberSession(session.structuredSession.sessionId)
        ? orcaChatGroupDeleteReason(t)
        : chatDeleteHostReason
      : t(
          'auto.components.right.sidebar.AiVaultSearchEvidence.sourceActionsUnavailable',
          'The transcript source is unavailable.'
        )
    : onRequestDelete
      ? aiVaultSessionDeleteBlockedReason(session, deleteHost, t)
      : t(
          'auto.components.right.sidebar.AiVaultSearchEvidence.sourceActionsUnavailable',
          'The transcript source is unavailable.'
        )
  const requestDelete = (): void => onRequestDelete?.(session)
  const draggable = !resumeDisabled && !onPick
  const detailsTooltip = detailsExpanded
    ? t('auto.components.right.sidebar.AiVaultSessionRow.hideDetails', 'Hide Details')
    : t('auto.components.right.sidebar.AiVaultSessionRow.showDetails', 'Show Details')
  const startResumeDrag = useCallback(
    (event: React.DragEvent<HTMLElement>): void => {
      event.stopPropagation()
      if (!draggable) {
        event.preventDefault()
        return
      }
      writeAiVaultSessionDragData(event.dataTransfer, {
        agent: session.agent,
        sessionId: session.sessionId,
        ...(session.structuredSession ? { structuredSession: session.structuredSession } : {}),
        title: rawTitle,
        command: resumeStartup.command,
        sessionFilePath: session.filePath,
        sessionExecutionHostId: session.executionHostId,
        codexHome: session.codexHome,
        sessionCwd: session.cwd ?? null,
        ...(resumeStartup.env ? { env: resumeStartup.env } : {}),
        ...(resumeStartup.envToDelete ? { envToDelete: resumeStartup.envToDelete } : {}),
        ...(resumeStartup.launchConfig ? { launchConfig: resumeStartup.launchConfig } : {}),
        ...(session.structuredSession ? {} : { realHomeStartup: realHomeResumeStartup })
      })
      window.dispatchEvent(new Event(AI_VAULT_SESSION_DRAG_START_EVENT))
    },
    [draggable, realHomeResumeStartup, session, resumeStartup, rawTitle]
  )

  const titleNode = (
    <div
      className={cn(
        'min-w-0 text-[13px] leading-[18px] text-foreground',
        draggable && 'cursor-grab active:cursor-grabbing',
        detailsExpanded ? 'line-clamp-2 [overflow-wrap:anywhere]' : 'flex-1 truncate'
      )}
      draggable={draggable}
      title={
        !draggable
          ? undefined
          : t(
              'auto.components.right.sidebar.AiVaultSessionRow.dragToResume',
              'Drag to resume in a new tab'
            )
      }
      onDragStart={startResumeDrag}
      onDragEnd={() => {
        window.dispatchEvent(new Event(AI_VAULT_SESSION_DRAG_END_EVENT))
      }}
    >
      {forked ? <ForkMarkedName name={title} /> : title}
    </div>
  )

  const agentMark = (
    <span className="relative flex size-3.5 shrink-0 items-center justify-center text-foreground-tertiary">
      <AgentIcon agent={session.agent} size={14} />
      {liveState && liveState !== 'done' ? (
        <AgentStateDot state={liveState} size="sm" className="absolute -bottom-0.5 -right-0.5" />
      ) : null}
    </span>
  )

  const trailingActions = (
    <SessionRowTrailingActions
      session={session}
      detailsExpanded={detailsExpanded}
      detailsId={detailsId}
      detailsTooltip={detailsTooltip}
      resumeDisabled={resumeDisabled}
      resumeHidden={resumeHidden}
      resumeLabel={resumeLabel}
      worktreeInfo={worktreeInfo}
      onToggleDetails={onToggleDetails}
      onJumpToOriginalPane={onJumpToOriginalPane}
      showJumpToWorktree={showJumpToWorktree}
      onJumpToWorktree={onJumpToWorktree}
      onResume={onResume}
      onContinueInNewSession={onContinueInNewSession}
      onResumeInNewChat={onResumeInNewChat}
      onResumeInNewCli={onResumeInNewCli}
      onCopyResume={onCopyResume}
      onCopyId={onCopyId}
      onCopyPath={onCopyPath}
      onOpenLog={onOpenLog}
      onRevealLog={onRevealLog}
      onOpenCwd={onOpenCwd}
      onRevealArtifacts={onRevealArtifacts}
      deleteBlockedReason={deleteBlockedReason}
      onRequestDelete={requestDelete}
      actionsHidden={Boolean(onPick) || detailsExpanded}
    />
  )

  const rowClassName =
    'group/session-row w-full min-w-0 cursor-pointer text-left transition-colors hover:bg-surface-hover'
  const handleRowClick = (event: React.MouseEvent<HTMLDivElement>): void => {
    const target = event.target
    if (target instanceof Node && !event.currentTarget.contains(target)) {
      return
    }
    if (onPick) {
      onPick()
    } else {
      onToggleDetails()
    }
  }

  const menuProps = {
    resumeDisabled,
    resumeHidden,
    resumeLabel,
    onResume,
    onContinueInNewSession,
    onResumeInNewChat,
    onResumeInNewCli,
    onJumpToOriginalPane,
    showJumpToWorktree,
    jumpWorkspaceId: worktreeInfo?.worktreeId,
    onJumpToWorktree,
    onCopyResume,
    onCopyId,
    onCopyPath,
    onOpenLog,
    onRevealLog,
    onOpenCwd,
    onRevealArtifacts,
    deleteBlockedReason,
    onDelete: requestDelete
  }

  const closedBody = (
    <div
      className={cn(rowClassName, 'flex items-center gap-2 px-3', CONTROL_HEIGHT.md)}
      onClick={handleRowClick}
    >
      {agentMark}
      {titleNode}
      <SessionTime
        value={updatedAt}
        className={cn('text-foreground-tertiary', !onPick && HIDE_ON_ROW_ACTIVITY_CLASS)}
      />
      {onPick ? null : (
        <div className={cn('shrink-0', REVEAL_ON_ROW_ACTIVITY_CLASS)}>{trailingActions}</div>
      )}
    </div>
  )

  const expandedBody = (
    <div className={cn(rowClassName, 'flex flex-col gap-1.5 px-3 py-2')} onClick={handleRowClick}>
      <div className="flex min-w-0 items-start gap-2">
        <span className="flex h-[18px] items-center">{agentMark}</span>
        {titleNode}
        <div className="ml-auto shrink-0">{trailingActions}</div>
      </div>
      {searchHit ? (
        <AiVaultSearchEvidence hit={searchHit} />
      ) : hasResumableContent && summary ? (
        <p className="line-clamp-3 select-text text-xs leading-4 text-foreground-tertiary [overflow-wrap:anywhere]">
          {summary}
        </p>
      ) : null}
      {hasResumableContent ? null : (
        <SessionUnsavedLine session={session} logAvailable={!onPick && Boolean(onOpenLog)} />
      )}
      <SessionMetadata
        session={session}
        liveState={liveState}
        updatedAt={updatedAt}
        worktreeInfo={worktreeInfo}
        vaultScope={vaultScope}
        sourceHostLabel={sourceHostLabel}
      />
      <SessionAccountLine session={session} />
      <div
        id={detailsId}
        className="flex flex-col gap-1.5"
        onPointerDown={(event) => event.stopPropagation()}
        onClick={(event) => event.stopPropagation()}
        onDoubleClick={(event) => event.stopPropagation()}
        onDragStart={(event) => {
          event.preventDefault()
          event.stopPropagation()
        }}
      >
        {onPick ? null : <SessionSubagentsSection session={session} resume={subagentResume} />}
        {onPick ? null : (
          <SessionOpenActions
            {...menuProps}
            targets={resumeTargets}
            referenceSession={isAntigravityReferenceSession(session)}
            onResumeInWorktree={onResumeInWorktree}
            onResumeInNewTab={onResumeInNewTab}
          />
        )}
      </div>
    </div>
  )

  const body = detailsExpanded ? expandedBody : closedBody
  if (onPick) {
    return body
  }
  return (
    <ContextMenu>
      <ContextMenuTrigger asChild className="block w-full min-w-0">
        {body}
      </ContextMenuTrigger>
      <ContextMenuContent>
        <SessionActionMenuItems menuKind="context" {...menuProps} />
      </ContextMenuContent>
    </ContextMenu>
  )
}
