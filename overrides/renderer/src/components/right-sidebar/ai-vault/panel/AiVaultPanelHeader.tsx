import { ImeInput } from '@/lib/text-input/ime/ime-text-field'
import type { KeyboardEvent, ReactNode, Ref } from 'react'
import { ListFilter, LoaderCircle, RefreshCw, Search, X } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { CONTROL_HEIGHT, FIELD_SURFACE_CLASS } from '@/components/ui/flat-surface-classes'
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover'
import { cn } from '@/lib/class-names'
import { useTranslate } from '@/i18n/use-translate'
import type {
  AiVaultAgent,
  AiVaultGroup,
  AiVaultScope
} from '@shared/ai-vault/contracts/ai-vault-types'
import type { ExecutionHostScope } from '@shared/execution-host/execution-host'
import {
  VaultHostScopeMenu,
  VaultScopeSwitch,
  VaultViewMenu
} from '@/components/right-sidebar/ai-vault/panel/AiVaultPanelControls'
import type { AiVaultHostScopeOption } from '@/components/right-sidebar/ai-vault/scope/ai-vault-host-scope'
import type { AiVaultSessionLimit } from '@/components/right-sidebar/ai-vault/session-list/ai-vault-session-limit'

type AiVaultPanelHeaderProps = {
  searching?: boolean
  query: string
  loading: boolean
  hasScanResult: boolean
  activeWorktreePath: string | null
  activeProjectKey: string | null
  scope: AiVaultScope
  executionHostScope: ExecutionHostScope
  hostScopeOptions: readonly AiVaultHostScopeOption[]
  agents: readonly AiVaultAgent[]
  group: AiVaultGroup
  hideEmptySessions: boolean
  sessionLimit: AiVaultSessionLimit
  adjustmentCount: number
  searchInputRef?: Ref<HTMLInputElement>
  headerAction?: ReactNode
  /** Sees search keys first; a handled key is default-prevented. */
  onSearchKeyDown?: (event: KeyboardEvent<HTMLInputElement>) => void
  onQueryChange: (query: string) => void
  onScopeChange: (scope: AiVaultScope) => void
  onExecutionHostScopeChange: (scope: ExecutionHostScope) => void
  onAgentEnabledChange: (agent: AiVaultAgent, enabled: boolean) => void
  onAllAgentsEnabledChange: (enabled: boolean) => void
  onGroupChange: (group: AiVaultGroup) => void
  /** Omitted when the list ignores the empty-session setting. */
  onHideEmptySessionsChange?: (hideEmptySessions: boolean) => void
  onSessionLimitChange: (limit: AiVaultSessionLimit) => void
  onReset: () => void
  onRefresh: () => void
}

export function AiVaultPanelHeader({
  query,
  searching = false,
  loading,
  activeWorktreePath,
  activeProjectKey,
  scope,
  executionHostScope,
  hostScopeOptions,
  agents,
  group,
  hideEmptySessions,
  sessionLimit,
  adjustmentCount,
  searchInputRef,
  headerAction,
  onSearchKeyDown,
  onQueryChange,
  onScopeChange,
  onExecutionHostScopeChange,
  onAgentEnabledChange,
  onAllAgentsEnabledChange,
  onGroupChange,
  onHideEmptySessionsChange,
  onSessionLimitChange,
  onReset,
  onRefresh
}: AiVaultPanelHeaderProps): React.JSX.Element {
  const t = useTranslate()
  const searchLabel = t(
    'auto.components.right.sidebar.AiVaultPanel.searchSessions',
    'Search sessions'
  )
  return (
    <div className="flex shrink-0 items-center gap-1 px-2 pb-1 pt-2">
      <div
        className={cn(
          'flex min-w-0 flex-1 items-center gap-1.5 rounded-md px-2 focus-within:ring-2 focus-within:ring-ring',
          CONTROL_HEIGHT.sm,
          FIELD_SURFACE_CLASS
        )}
      >
        <Search className="size-3.5 shrink-0 text-foreground-tertiary" />
        <ImeInput
          ref={searchInputRef}
          value={query}
          onChange={(event) => onQueryChange(event.target.value)}
          placeholder={searchLabel}
          className="min-w-0 flex-1 bg-transparent text-xs text-foreground outline-none placeholder:text-foreground-tertiary"
          aria-label={searchLabel}
          onKeyDown={(event) => {
            onSearchKeyDown?.(event)
            if (event.key === 'Escape' && !event.defaultPrevented) {
              event.stopPropagation()
              onQueryChange('')
            }
          }}
          spellCheck={false}
        />
        {query ? (
          <Button
            type="button"
            variant="ghost-muted"
            size="icon-xs"
            className="-mr-2 shrink-0"
            onClick={() => onQueryChange('')}
            aria-label={t('auto.components.right.sidebar.AiVaultPanel.clearSearch', 'Clear search')}
          >
            <X />
          </Button>
        ) : null}
      </div>
      <Popover>
        <PopoverTrigger asChild>
          <Button
            type="button"
            variant="ghost-muted"
            size="icon-xs"
            className="relative shrink-0"
            aria-label={t(
              'auto.components.right.sidebar.AiVaultPanelControls.viewOptionsAriaLabel',
              'Session History view options'
            )}
          >
            <ListFilter />
            {adjustmentCount > 0 ? (
              <span
                aria-hidden
                className="absolute right-0.5 top-0.5 flex h-3.5 min-w-3.5 items-center justify-center rounded-full bg-foreground px-1 text-[9px] font-medium leading-none text-background"
              >
                {adjustmentCount}
              </span>
            ) : null}
          </Button>
        </PopoverTrigger>
        <PopoverContent align="end" className="flex w-80 flex-col gap-2 p-2">
          <VaultScopeSwitch
            scope={scope}
            workspaceAvailable={Boolean(activeWorktreePath)}
            projectAvailable={Boolean(activeProjectKey)}
            onScopeChange={onScopeChange}
          />
          <div className="flex items-center justify-between gap-2 [&_button]:h-7 [&_button]:w-auto [&_button]:min-w-7 [&_button]:max-w-56">
            <VaultHostScopeMenu
              executionHostScope={executionHostScope}
              hostOptions={hostScopeOptions}
              onExecutionHostScopeChange={onExecutionHostScopeChange}
            />
            <VaultViewMenu
              searching={searching}
              agents={agents}
              group={group}
              hideEmptySessions={hideEmptySessions}
              sessionLimit={sessionLimit}
              adjustmentCount={adjustmentCount}
              onAgentEnabledChange={onAgentEnabledChange}
              onAllAgentsEnabledChange={onAllAgentsEnabledChange}
              onGroupChange={onGroupChange}
              onHideEmptySessionsChange={onHideEmptySessionsChange}
              onSessionLimitChange={onSessionLimitChange}
              onReset={onReset}
            />
          </div>
        </PopoverContent>
      </Popover>
      <Button
        type="button"
        variant="ghost-muted"
        size="icon-xs"
        className="shrink-0"
        aria-label={t(
          'auto.components.right.sidebar.AiVaultPanel.refreshSessionHistory',
          'Refresh Session History'
        )}
        onClick={onRefresh}
        disabled={searching && loading}
        aria-busy={loading}
      >
        {loading ? <LoaderCircle className="animate-spin" /> : <RefreshCw />}
      </Button>
      {headerAction}
    </div>
  )
}
