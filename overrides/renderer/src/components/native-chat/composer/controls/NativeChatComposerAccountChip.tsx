import { useCallback, useMemo } from 'react'
import { ChevronDown } from 'lucide-react'
import { useAppStore } from '@/store'
import { useTranslate } from '@/i18n/use-translate'
import { cn } from '@/lib/class-names'
import { ClaudeSwitcherMenu } from '@/components/status-bar/accounts/ClaudeSwitcherMenu'
import { CodexSwitcherMenu } from '@/components/status-bar/accounts/CodexSwitcherMenu'
import { getOwnerAccountRows } from '@/components/status-bar/accounts/owner-account-rows'
import { useProviderAccountList } from '@/components/status-bar/accounts/use-provider-account-list'
import { signedInClaudeAccountCount } from '@/components/status-bar/accounts/status-bar-claude-accounts'
import {
  getClaudeAccountRosterSyncKey,
  getCodexAccountSyncKey
} from '@/components/status-bar/accounts/provider-account-sync-key'
import { useAccountOwnerUsage } from '@/components/status-bar/usage/use-owner-usage-rate-limits'
import {
  ProviderDetailsTriggerContext,
  type ProviderDetailsTriggerRender
} from '@/components/status-bar/usage/ProviderDetailsMenu'
import {
  emptyClaudeAccountsState,
  emptyCodexAccountsState,
  type ProviderAccountsSnapshot
} from '@/runtime/provider-accounts/observations/runtime-provider-accounts-client'
import {
  accountOwnerFor,
  wslHostDistroForTarget
} from '@/runtime/provider-accounts/ownership/wsl-host-account-owner'
import { useNativeChatComposerPillState } from '@/components/native-chat/composer/native-chat-composer-pill-state'
import { COMPOSER_PILL_CHIP_CLASSES } from '@/components/native-chat/composer/controls/composer-pill-chip'
import type { RuntimeClientTarget } from '@shared/remote-runtime/host-catalog/runtime-client-target'

type AccountProvider = 'claude' | 'codex'

const EMPTY_ROSTERS: { [P in AccountProvider]: ProviderAccountsSnapshot[P] } = {
  claude: emptyClaudeAccountsState(),
  codex: emptyCodexAccountsState()
}

const PROVIDER_NAMES: Record<AccountProvider, string> = { claude: 'Claude', codex: 'Codex' }

function signedInAccountCount<P extends AccountProvider>(
  provider: P,
  roster: ProviderAccountsSnapshot[P]
): number {
  if (provider === 'claude') {
    return signedInClaudeAccountCount(roster as ProviderAccountsSnapshot['claude'])
  }
  const codex = roster as ProviderAccountsSnapshot['codex']
  const managed = codex.accounts.filter((account) => account.managedHomeRuntime !== 'wsl').length
  return managed + (codex.systemDefault?.hasAuth ? 1 : 0)
}

export function NativeChatComposerAccountChip({
  agent
}: {
  agent?: string
}): React.JSX.Element | null {
  const { accountHost } = useNativeChatComposerPillState()
  if (!accountHost || (agent !== 'claude' && agent !== 'codex')) {
    return null
  }
  return <ComposerAccountSwitcher provider={agent} host={accountHost} />
}

function ComposerAccountSwitcher({
  provider,
  host
}: {
  provider: AccountProvider
  host: RuntimeClientTarget
}): React.JSX.Element | null {
  const t = useTranslate()
  const distro = useAppStore((state) => wslHostDistroForTarget(host, state.runtimeEnvironments))
  const owner = useMemo(() => accountOwnerFor(host, distro), [host, distro])
  const ownerUsage = useAccountOwnerUsage(
    owner,
    useAppStore((state) => state.rateLimits),
    null,
    { includeAntigravity: false }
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
    EMPTY_ROSTERS[provider],
    !ownerUsage.remoteOwner || owner.wslHostDistro !== null
  )
  const { roster } = getOwnerAccountRows(
    provider,
    ownerUsage,
    local.accounts,
    EMPTY_ROSTERS[provider]
  )
  const renderTrigger = useCallback<ProviderDetailsTriggerRender>(
    ({ accountLabel, ariaLabel }) => (
      <button
        type="button"
        data-composer-account-chip=""
        aria-label={
          accountLabel
            ? t('overrides.composer.accountChip', '{{provider}} account: {{account}}', {
                provider: PROVIDER_NAMES[provider],
                account: accountLabel
              })
            : ariaLabel
        }
        className={cn(
          'inline-flex max-w-48 min-w-0 items-center outline-none focus-visible:ring-2 focus-visible:ring-ring',
          COMPOSER_PILL_CHIP_CLASSES
        )}
      >
        <span data-composer-label className="truncate">
          {accountLabel ?? PROVIDER_NAMES[provider]}
        </span>
        <ChevronDown className="size-2.5 shrink-0 text-foreground-quaternary" aria-hidden />
      </button>
    ),
    [provider, t]
  )
  if (signedInAccountCount(provider, roster) < 2) {
    return null
  }
  const rateLimits = ownerUsage.rateLimits[provider]
  return (
    <ProviderDetailsTriggerContext.Provider value={renderTrigger}>
      {provider === 'claude' ? (
        <ClaudeSwitcherMenu claude={rateLimits} ownerUsage={ownerUsage} />
      ) : rateLimits ? (
        <CodexSwitcherMenu codex={rateLimits} ownerUsage={ownerUsage} />
      ) : null}
    </ProviderDetailsTriggerContext.Provider>
  )
}
