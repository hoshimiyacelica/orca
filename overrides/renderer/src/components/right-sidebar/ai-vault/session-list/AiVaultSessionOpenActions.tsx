import type React from 'react'
import { MoreHorizontal, Play } from 'lucide-react'
import { Button } from '@/components/ui/button'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger
} from '@/components/ui/dropdown-menu'
import { useTranslate } from '@/i18n/use-translate'
import { SessionActionMenuItems } from '@/components/right-sidebar/ai-vault/session-list/AiVaultSessionActionMenuItems'
import { aiVaultResumeInSessionWorkspaceLabel } from '@/components/right-sidebar/ai-vault/session-list/ai-vault-session-worktree-affordances'
import type { SessionResumeTargetActions } from '@/components/right-sidebar/ai-vault/session-list/session-resume-target-actions'

export function SessionOpenActions({
  targets,
  referenceSession,
  onResumeInWorktree,
  onResumeInNewTab,
  ...menuProps
}: Omit<React.ComponentProps<typeof SessionActionMenuItems>, 'menuKind'> & {
  targets: SessionResumeTargetActions
  referenceSession: boolean
  onResumeInWorktree: () => void
  onResumeInNewTab: () => void
}): React.JSX.Element {
  const t = useTranslate()
  const hasTargetItems = targets.worktree.visible || targets.newTab.visible
  return (
    <div className="flex items-center gap-1">
      {menuProps.resumeHidden ? null : (
        <Button
          type="button"
          variant="secondary"
          size="sm"
          disabled={menuProps.resumeDisabled}
          draggable={false}
          onClick={menuProps.onResume}
          data-testid="ai-vault-session-open"
        >
          <Play className="size-3" />
          {menuProps.resumeLabel}
        </Button>
      )}
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button
            type="button"
            variant="ghost-muted"
            size="icon-xs"
            aria-label={t(
              'auto.components.right.sidebar.AiVaultSessionRow.moreSessionActions',
              'More Session Actions'
            )}
            draggable={false}
            data-testid="ai-vault-session-more-actions-expanded"
          >
            <MoreHorizontal />
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="start">
          {targets.worktree.visible ? (
            <DropdownMenuItem
              disabled={targets.worktree.disabled}
              onSelect={onResumeInWorktree}
              data-testid="ai-vault-session-resume-in-worktree"
            >
              <Play className="size-3.5" />
              {referenceSession
                ? t('aiVault.continueInCli', 'Continue in CLI')
                : aiVaultResumeInSessionWorkspaceLabel(targets.worktree.worktreeId, t)}
            </DropdownMenuItem>
          ) : null}
          {targets.newTab.visible ? (
            <DropdownMenuItem
              disabled={targets.newTab.disabled}
              onSelect={onResumeInNewTab}
              data-testid="ai-vault-session-resume-in-new-tab"
            >
              <Play className="size-3.5" />
              {referenceSession
                ? t('aiVault.continueInCliNewTab', 'Continue in CLI tab')
                : t(
                    'auto.components.right.sidebar.AiVaultSessionRow.resumeInNewTab',
                    'Resume in New Tab'
                  )}
            </DropdownMenuItem>
          ) : null}
          {hasTargetItems ? <DropdownMenuSeparator /> : null}
          <SessionActionMenuItems {...menuProps} resumeHidden />
        </DropdownMenuContent>
      </DropdownMenu>
    </div>
  )
}
