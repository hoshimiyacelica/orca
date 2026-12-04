import type React from 'react'
import { MoreHorizontal, Play } from 'lucide-react'
import { Button } from '@/components/ui/button'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuTrigger
} from '@/components/ui/dropdown-menu'
import { useTranslate } from '@/i18n/use-translate'
import { SessionActionMenuItems } from '@/components/right-sidebar/ai-vault/session-list/AiVaultSessionActionMenuItems'

export function SessionOpenActions(
  props: Omit<React.ComponentProps<typeof SessionActionMenuItems>, 'menuKind'>
): React.JSX.Element {
  const t = useTranslate()
  return (
    <div className="flex items-center gap-1">
      {props.resumeHidden ? null : (
        <Button
          type="button"
          variant="secondary"
          size="sm"
          disabled={props.resumeDisabled}
          draggable={false}
          onClick={props.onResume}
          data-testid="ai-vault-session-open"
        >
          <Play className="size-3" />
          {props.resumeLabel}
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
          <SessionActionMenuItems {...props} />
        </DropdownMenuContent>
      </DropdownMenu>
    </div>
  )
}
