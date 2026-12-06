import { forwardRef, useCallback, useLayoutEffect, useMemo, useRef } from 'react'
import { ChevronDown, UserRound } from 'lucide-react'
import { useAppStore } from '@/store'
import { useTranslate } from '@/i18n/use-translate'
import { cn } from '@/lib/class-names'
import { ClaudeSwitcherMenu } from '@/components/status-bar/accounts/ClaudeSwitcherMenu'
import { CodexSwitcherMenu } from '@/components/status-bar/accounts/CodexSwitcherMenu'
import { getOwnerAccountRows } from '@/components/status-bar/accounts/owner-account-rows'
import { useProviderAccountList } from '@/components/status-bar/accounts/use-provider-account-list'
import {
  getClaudeAccountRosterSyncKey,
  getCodexAccountSyncKey
} from '@/components/status-bar/accounts/provider-account-sync-key'
import { useAccountOwnerUsage } from '@/components/status-bar/usage/use-owner-usage-rate-limits'
import {
  ChatPinnedProviderMenuContext,
  type ProviderDetailsTriggerRender
} from '@/components/status-bar/usage/chat-pinned-provider-menu'
import {
  emptyClaudeAccountsState,
  emptyCodexAccountsState,
  type ProviderAccountsSnapshot
} from '@/runtime/provider-accounts/observations/runtime-provider-accounts-client'
import {
  accountOwnerFor,
  wslHostDistroForTarget,
  type AccountOwner
} from '@/runtime/provider-accounts/ownership/wsl-host-account-owner'
import { useNativeChatComposerPillState } from '@/components/native-chat/composer/native-chat-composer-pill-state'
import { COMPOSER_PILL_CHIP_CLASSES } from '@/components/native-chat/composer/controls/composer-pill-chip'
import {
  chatAccountRuntime,
  claudeGroupSignedInCount,
  codexGroupSignedInCount,
  pinOwnerUsageToChatRuntime,
  savedAccountsInGroup,
  UNREAD_CODEX_LIMITS,
  type ComposerAccountProvider
} from '@/components/native-chat/composer/controls/composer-account-group'
import type { RateLimitRuntimeTarget } from '@shared/agent-usage/rate-limits/rate-limit-types'

const EMPTY_CLAUDE_ROSTER = emptyClaudeAccountsState()
const EMPTY_CODEX_ROSTER = emptyCodexAccountsState()

const PROVIDER_NAMES: Record<ComposerAccountProvider, string> = {
  claude: 'Claude',
  codex: 'Codex'
}

const MENU_CLOSE_FOCUS_WINDOW_MS = 500

type ChipSwitcherProps = {
  owner: AccountOwner
  runtime: RateLimitRuntimeTarget
  focusComposer?: () => void
}

export function NativeChatComposerAccountChip({
  agent,
  focusComposer
}: {
  agent?: string
  focusComposer?: () => void
}): React.JSX.Element | null {
  const { accountHost } = useNativeChatComposerPillState()
  const provider = agent === 'claude' || agent === 'codex' ? agent : null
  const distro = useAppStore((state) =>
    accountHost ? wslHostDistroForTarget(accountHost, state.runtimeEnvironments) : null
  )
  const owner = useMemo(
    () => (accountHost ? accountOwnerFor(accountHost, distro) : null),
    [accountHost, distro]
  )
  const runtime = useMemo(() => (owner ? chatAccountRuntime(owner) : null), [owner])
  const ownerKeepsSavedAccounts = owner?.target.kind === 'local'
  const mayListTwo = useAppStore(
    (state) =>
      !ownerKeepsSavedAccounts ||
      (provider !== null &&
        runtime !== null &&
        savedAccountsInGroup(state.settings, provider, runtime) > 0)
  )
  if (!owner || !runtime || !provider || !mayListTwo) {
    return null
  }
  return provider === 'claude' ? (
    <ClaudeComposerAccountSwitcher owner={owner} runtime={runtime} focusComposer={focusComposer} />
  ) : (
    <CodexComposerAccountSwitcher owner={owner} runtime={runtime} focusComposer={focusComposer} />
  )
}

function ClaudeComposerAccountSwitcher({
  owner,
  runtime,
  focusComposer
}: ChipSwitcherProps): React.JSX.Element | null {
  const { ownerUsage, roster } = useOwnerAccountRoster(
    'claude',
    owner,
    runtime,
    EMPTY_CLAUDE_ROSTER
  )
  const renderTrigger = useAccountChipTrigger('claude', focusComposer)
  if (claudeGroupSignedInCount(roster, runtime) < 2) {
    return null
  }
  return (
    <ChatPinnedProviderMenuContext.Provider value={renderTrigger}>
      <ClaudeSwitcherMenu claude={ownerUsage.rateLimits.claude} ownerUsage={ownerUsage} />
    </ChatPinnedProviderMenuContext.Provider>
  )
}

function CodexComposerAccountSwitcher({
  owner,
  runtime,
  focusComposer
}: ChipSwitcherProps): React.JSX.Element | null {
  const { ownerUsage, roster } = useOwnerAccountRoster('codex', owner, runtime, EMPTY_CODEX_ROSTER)
  const renderTrigger = useAccountChipTrigger('codex', focusComposer)
  if (codexGroupSignedInCount(roster, runtime) < 2) {
    return null
  }
  return (
    <ChatPinnedProviderMenuContext.Provider value={renderTrigger}>
      <CodexSwitcherMenu
        codex={ownerUsage.rateLimits.codex ?? UNREAD_CODEX_LIMITS}
        ownerUsage={ownerUsage}
      />
    </ChatPinnedProviderMenuContext.Provider>
  )
}

function useOwnerAccountRoster<P extends ComposerAccountProvider>(
  provider: P,
  owner: AccountOwner,
  runtime: RateLimitRuntimeTarget,
  emptyRoster: ProviderAccountsSnapshot[P]
) {
  const observed = useAccountOwnerUsage(
    owner,
    useAppStore((state) => state.rateLimits),
    null,
    {
      includeAntigravity: false
    }
  )
  const ownerUsage = useMemo(
    () => pinOwnerUsageToChatRuntime(observed, runtime),
    [observed, runtime]
  )
  const syncKey = useAppStore((state) =>
    provider === 'claude'
      ? getClaudeAccountRosterSyncKey(state.settings)
      : getCodexAccountSyncKey(state.settings)
  )
  const local = useProviderAccountList(
    provider,
    owner.target,
    syncKey,
    emptyRoster,
    !ownerUsage.remoteOwner || owner.wslHostDistro !== null
  )
  const { roster } = getOwnerAccountRows(provider, ownerUsage, local.accounts, emptyRoster)
  return { ownerUsage, roster }
}

function useAccountChipTrigger(
  provider: ComposerAccountProvider,
  focusComposer: (() => void) | undefined
): ProviderDetailsTriggerRender {
  const t = useTranslate()
  return useCallback<ProviderDetailsTriggerRender>(
    ({ accountLabel, ariaLabel }) => (
      <AccountChipButton
        label={accountLabel ?? PROVIDER_NAMES[provider]}
        aria-label={
          accountLabel
            ? t('overrides.composer.accountChip', '{{provider}} account: {{account}}', {
                provider: PROVIDER_NAMES[provider],
                account: accountLabel
              })
            : ariaLabel
        }
        focusComposer={focusComposer}
      />
    ),
    [provider, t, focusComposer]
  )
}

const AccountChipButton = forwardRef<
  HTMLButtonElement,
  React.ComponentPropsWithoutRef<'button'> & {
    label: string
    focusComposer?: () => void
    'data-state'?: string
  }
>(function AccountChipButton({ label, focusComposer, className, onFocus, ...props }, ref) {
  const open = props['data-state'] === 'open'
  const wasOpen = useRef(open)
  const returnFocus = useRef(false)
  useLayoutEffect(() => {
    const closed = wasOpen.current && !open
    wasOpen.current = open
    if (!closed) {
      return
    }
    returnFocus.current = true
    const expire = window.setTimeout(() => {
      returnFocus.current = false
    }, MENU_CLOSE_FOCUS_WINDOW_MS)
    return () => {
      window.clearTimeout(expire)
      returnFocus.current = false
    }
  }, [open])
  return (
    <button
      {...props}
      ref={ref}
      type="button"
      data-composer-account-chip=""
      className={cn(
        'inline-flex max-w-48 min-w-0 items-center outline-none focus-visible:ring-2 focus-visible:ring-ring',
        COMPOSER_PILL_CHIP_CLASSES,
        className
      )}
      onFocus={(event) => {
        onFocus?.(event)
        if (returnFocus.current && focusComposer) {
          returnFocus.current = false
          focusComposer()
        }
      }}
    >
      <UserRound data-composer-compact-icon className="hidden size-3.5 shrink-0" aria-hidden />
      <span data-composer-label className="truncate">
        {label}
      </span>
      <ChevronDown className="size-2.5 shrink-0 text-foreground-quaternary" aria-hidden />
    </button>
  )
})
