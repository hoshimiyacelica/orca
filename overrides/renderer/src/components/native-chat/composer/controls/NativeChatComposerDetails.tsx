import { useMemo } from 'react'
import { Folder, GitBranch } from 'lucide-react'
import { useShallow } from 'zustand/react/shallow'
import { toast } from 'sonner'
import { useAppStore } from '@/store'
import { cn } from '@/lib/class-names'
import { useTranslate } from '@/i18n/use-translate'
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip'
import { FadingText } from '@/components/fading-text/FadingText'
import { getWorktreeGitIdentityDisplay } from '@shared/worktree/row-display/git-identity-display'
import { getWslDistroFromPath } from '@/runtime/hosts/preflight/local-preflight-context'
import {
  createNativeChatComposerWorkspaceSelector,
  type NativeChatComposerWorkspaceTarget
} from '@/components/native-chat/composer/controls/native-chat-composer-workspace'
import type { NativeChatStructuredComposerTransport } from '@/components/native-chat/composer/submit/native-chat-structured-composer-transport'
import { NativeChatAntigravityAuthChip } from '@/components/native-chat/antigravity-auth/NativeChatAntigravityAuthChip'
import { NativeChatContextUsageRing } from '@/components/native-chat/usage/NativeChatContextUsageRing'
import { summarizeContextUsage } from '@shared/native-chat/native-chat-context-usage-summary'
import {
  contextUsageLevel,
  type ContextUsageLevel
} from '@/components/native-chat/composer/controls/native-chat-context-usage-level'

const TARGET_TEXT = 'min-w-0 text-xs leading-4'

const ROW_TEXT = `${TARGET_TEXT} overflow-x-clip text-ellipsis whitespace-nowrap`

const RING_CLASSES =
  'flex [&_svg]:size-3 [&_circle:first-child]:stroke-context-ring-track [&_circle:first-child]:opacity-100'

const RING_LEVEL_CLASSES: Record<ContextUsageLevel, string> = {
  normal: '',
  warning: '[&_button]:text-status-warning',
  danger: '[&_button]:text-destructive'
}

type NativeChatComposerDetailsProps = {
  terminalTabId: string
  structuredTransport?: NativeChatComposerWorkspaceTarget &
    Partial<Pick<NativeChatStructuredComposerTransport, 'contextUsage'>>
  pendingCreationId?: string
}

export function NativeChatComposerDetails({
  terminalTabId,
  structuredTransport,
  pendingCreationId
}: NativeChatComposerDetailsProps): React.JSX.Element | null {
  const targetShown = useAppStore((state) => state.settings?.nativeChatComposerDetails === true)
  const contextUsage = structuredTransport?.contextUsage ?? null
  const usage = useMemo(
    () => (contextUsage ? summarizeContextUsage(contextUsage) : null),
    [contextUsage]
  )
  if (!targetShown && !usage) {
    return null
  }
  return (
    <div
      data-composer-details=""
      className="mt-2 flex h-7 min-w-0 items-center gap-2 text-foreground-tertiary"
    >
      {targetShown ? (
        <ComposerTargetChip
          terminalTabId={terminalTabId}
          structuredTransport={structuredTransport}
          pendingCreationId={pendingCreationId}
        />
      ) : null}
      <span className="ml-auto flex shrink-0 items-center gap-1">
        {targetShown ? (
          <span className="flex min-w-0 items-center empty:hidden [&>button]:h-7">
            <NativeChatAntigravityAuthChip textClassName={ROW_TEXT} />
          </span>
        ) : null}
        {usage ? (
          <span
            data-composer-context-level={contextUsageLevel(usage.percentage)}
            className={cn(RING_CLASSES, RING_LEVEL_CLASSES[contextUsageLevel(usage.percentage)])}
          >
            <NativeChatContextUsageRing usage={usage} />
          </span>
        ) : null}
      </span>
    </div>
  )
}

function ComposerTargetChip({
  terminalTabId,
  structuredTransport,
  pendingCreationId
}: NativeChatComposerDetailsProps): React.JSX.Element | null {
  const t = useTranslate()
  const { worktreeId, runtimeEnvironmentId } = structuredTransport ?? {}
  const creationId = pendingCreationId ?? structuredTransport?.pendingCreationId
  const hasTransport = structuredTransport !== undefined
  const selector = useMemo(
    () =>
      createNativeChatComposerWorkspaceSelector(
        terminalTabId,
        hasTransport
          ? { worktreeId, runtimeEnvironmentId: runtimeEnvironmentId ?? null }
          : undefined,
        creationId
      ),
    [terminalTabId, worktreeId, runtimeEnvironmentId, hasTransport, creationId]
  )
  const { repoId, hostId, machine, checkout, kind, path, branch, head } = useAppStore(
    useShallow(selector)
  )
  const project = useAppStore(
    (state) => state.repos.find((repo) => repo.id === repoId)?.displayName
  )
  const name = project ?? checkout
  if (!name) {
    return null
  }
  const identity = getWorktreeGitIdentityDisplay({ branch, head })
  const place =
    identity?.kind === 'branch'
      ? identity.branchName
      : identity
        ? identity.shortHead
        : checkout && checkout !== name
          ? checkout
          : null
  const hostName =
    hostId && hostId !== 'local' ? (machine ?? null) : getWslDistroFromPath(path ?? null)
  const label = [hostName ? `${hostName} · ${name}` : name, place].filter(Boolean).join(' › ')
  const Icon = kind === 'worktree' ? GitBranch : Folder
  const copyPath = async (): Promise<void> => {
    if (!path) {
      return
    }
    try {
      await window.api.ui.writeClipboardText(path)
      toast.success(t('components.native-chat.copyMessage.copied', 'Copied'))
    } catch {
      toast.error(t('components.native-chat.composerWorkspace.copyFailed', 'Failed to copy'))
    }
  }
  return (
    <Tooltip>
      <TooltipTrigger asChild>
        <button
          type="button"
          data-composer-target-chip=""
          aria-label={t('overrides.composer.targetChip', 'Runs in {{target}}', { target: label })}
          className="flex h-7 min-w-0 shrink items-center gap-1.5 rounded-lg px-2 text-foreground-tertiary outline-none hover:bg-surface-hover hover:text-muted-foreground focus-visible:ring-2 focus-visible:ring-ring"
          onClick={() => void copyPath()}
        >
          <Icon className="size-3.5 shrink-0" aria-hidden />
          <FadingText className={TARGET_TEXT}>{label}</FadingText>
        </button>
      </TooltipTrigger>
      {path ? (
        <TooltipContent side="top" sideOffset={4}>
          {path}
        </TooltipContent>
      ) : null}
    </Tooltip>
  )
}
