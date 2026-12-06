import type {
  ProviderRateLimits,
  RateLimitRuntimeTarget
} from '@shared/agent-usage/rate-limits/rate-limit-types'
import type { GlobalSettings } from '@shared/settings/global-settings-types'
import type { RuntimeClientTarget } from '@shared/remote-runtime/host-catalog/runtime-client-target'
import { parseWslUncPath } from '@shared/file-access/wsl-paths'
import { claudeAccountDistroKey, claudeAccountIdentityKey } from '@shared/claude-account-identity'
import type { ProviderAccountsSnapshot } from '@/runtime/provider-accounts/observations/runtime-provider-accounts-client'
import type { AccountOwner } from '@/runtime/provider-accounts/ownership/wsl-host-account-owner'
import type { OwnerUsageRateLimits } from '@/components/status-bar/usage/use-owner-usage-rate-limits'
import { signedInClaudeAccountCount } from '@/components/status-bar/accounts/status-bar-claude-accounts'
import { getCodexStatusWslKey } from '@/components/status-bar/accounts/status-bar-runtime-targets'

export type ComposerAccountProvider = 'claude' | 'codex'

const HOST_RUNTIME: RateLimitRuntimeTarget = { runtime: 'host', wslDistro: null }

export function chatAccountHost(
  host: RuntimeClientTarget | null,
  chatPath: string | null
): RuntimeClientTarget | null {
  return host?.kind === 'local' && chatPath && parseWslUncPath(chatPath) ? null : host
}

export function chatAccountRuntime(owner: AccountOwner): RateLimitRuntimeTarget {
  return owner.wslHostDistro ? { runtime: 'wsl', wslDistro: owner.wslHostDistro } : HOST_RUNTIME
}

function sameRuntime(left: RateLimitRuntimeTarget, right: RateLimitRuntimeTarget): boolean {
  return (
    left.runtime === right.runtime &&
    (left.runtime === 'host' ||
      claudeAccountDistroKey(left.wslDistro) === claudeAccountDistroKey(right.wslDistro))
  )
}

export function pinOwnerUsageToChatRuntime(
  ownerUsage: OwnerUsageRateLimits,
  runtime: RateLimitRuntimeTarget
): OwnerUsageRateLimits {
  const limits = ownerUsage.rateLimits
  const claudeMatches = sameRuntime(limits.claudeTarget, runtime)
  const codexMatches = sameRuntime(limits.codexTarget, runtime)
  if (claudeMatches && codexMatches) {
    return ownerUsage
  }
  return {
    ...ownerUsage,
    rateLimits: {
      ...limits,
      claudeTarget: runtime,
      codexTarget: runtime,
      claude: claudeMatches ? limits.claude : null,
      codex: codexMatches ? limits.codex : null,
      inactiveClaudeAccounts: claudeMatches ? limits.inactiveClaudeAccounts : [],
      inactiveCodexAccounts: codexMatches ? limits.inactiveCodexAccounts : []
    }
  }
}

export const UNREAD_CODEX_LIMITS: ProviderRateLimits = {
  provider: 'codex',
  session: null,
  weekly: null,
  updatedAt: 0,
  error: null,
  status: 'idle'
}

export function claudeGroupSignedInCount(
  roster: ProviderAccountsSnapshot['claude'],
  runtime: RateLimitRuntimeTarget
): number {
  if (runtime.runtime === 'host') {
    return signedInClaudeAccountCount(roster)
  }
  const distro = claudeAccountDistroKey(runtime.wslDistro)
  const identities = new Set(
    roster.accounts
      .filter(
        (account) =>
          account.managedAuthRuntime === 'wsl' &&
          claudeAccountDistroKey(account.wslDistro) === distro &&
          !account.needsSignIn &&
          !account.runsOnSystemDefault
      )
      .map((account) => claudeAccountIdentityKey(account) ?? `record:${account.id}`)
  )
  return identities.size
}

export function codexGroupSignedInCount(
  roster: ProviderAccountsSnapshot['codex'],
  runtime: RateLimitRuntimeTarget
): number {
  if (runtime.runtime === 'host') {
    const managed = roster.accounts.filter((account) => account.managedHomeRuntime !== 'wsl')
    return managed.length + (roster.systemDefault?.hasAuth ? 1 : 0)
  }
  const distro = getCodexStatusWslKey(runtime.wslDistro)
  return roster.accounts.filter(
    (account) =>
      account.managedHomeRuntime === 'wsl' && getCodexStatusWslKey(account.wslDistro) === distro
  ).length
}

export function savedAccountsInGroup(
  settings: Pick<GlobalSettings, 'claudeManagedAccounts' | 'codexManagedAccounts'> | null,
  provider: ComposerAccountProvider,
  runtime: RateLimitRuntimeTarget
): number {
  if (!settings) {
    return 0
  }
  if (provider === 'claude') {
    const distro = claudeAccountDistroKey(runtime.wslDistro)
    return settings.claudeManagedAccounts.filter((account) =>
      runtime.runtime === 'host'
        ? account.managedAuthRuntime !== 'wsl'
        : account.managedAuthRuntime === 'wsl' &&
          claudeAccountDistroKey(account.wslDistro) === distro
    ).length
  }
  const distro = getCodexStatusWslKey(runtime.wslDistro)
  return settings.codexManagedAccounts.filter((account) =>
    runtime.runtime === 'host'
      ? account.managedHomeRuntime !== 'wsl'
      : account.managedHomeRuntime === 'wsl' && getCodexStatusWslKey(account.wslDistro) === distro
  ).length
}
