import type { ManagedAccountDisplayNames } from '@shared/agent-accounts/managed-account-display-names'
import { getManagedAccountDisplayName } from '@shared/agent-accounts/managed-account-display-names'
import {
  getProviderDisplayName,
  WEEKLY_WINDOW_MINUTES
} from '@shared/agent-usage/display/usage-provider-windows'
import type {
  InactiveAccountUsage,
  ProviderRateLimits,
  RateLimitState,
  RateLimitWindow
} from '@shared/agent-usage/rate-limits/rate-limit-types'
import { COPILOT_AIC_BUCKET_NAME } from '@shared/agent-usage/rate-limits/copilot-usage-buckets'
import { formatPlanLabel } from '@/components/status-bar/usage/usage-roster-formatting'

export type UsageMeterWindowKind = 'session' | 'week'
export type UsageMeterLevel = 'accent' | 'warning' | 'danger'

export type UsageMeterWindow = {
  kind: UsageMeterWindowKind
  usedFraction: number
  resetsAt: number | null
}

export type DisplayedWindowResolution = {
  window: UsageMeterWindow
  isFallback: boolean
}

export type UsageMeterEntry = {
  key: string
  provider: ProviderRateLimits['provider']
  title: string
  accountName: string | null
  active: boolean
  sharesProvider: boolean
  windows: readonly UsageMeterWindow[]
  error: string | null
}

export const USAGE_METER_WARNING_FRACTION = 0.8
export const USAGE_METER_DANGER_FRACTION = 0.95
export const USAGE_METER_TICK_MS = 30_000
export const USAGE_METER_REFRESH_MS = 300_000
export const USAGE_METER_VISIBLE_ROWS = 4
export const USAGE_METER_ROW_METRICS = {
  padding: 8,
  name: 20,
  meter: 24,
  meterGap: 6,
  listGap: 2
} as const
export const USAGE_METER_IDLE_OPACITY = 0.5
export const USAGE_METER_WINDOW_KINDS: readonly UsageMeterWindowKind[] = ['session', 'week']

type ProviderSlotKey = keyof Pick<
  RateLimitState,
  | 'claude'
  | 'codex'
  | 'opencodeGo'
  | 'kimi'
  | 'antigravity'
  | 'minimax'
  | 'grok'
  | 'cursor'
  | 'copilot'
  | 'zcode'
  | 'muse'
  | 'deepseek'
>

type ProviderSlot = {
  stateKey: ProviderSlotKey
  provider: ProviderRateLimits['provider']
  inactiveKey: 'inactiveClaudeAccounts' | 'inactiveCodexAccounts' | null
  namesKey: 'claude' | 'codex' | null
  geminiBucketsOnly: boolean
  primaryBucketName: string | null
}

const PROVIDER_SLOTS: readonly ProviderSlot[] = [
  slot('claude', 'claude', { inactiveKey: 'inactiveClaudeAccounts', namesKey: 'claude' }),
  slot('codex', 'codex', { inactiveKey: 'inactiveCodexAccounts', namesKey: 'codex' }),
  slot('opencodeGo', 'opencode-go'),
  slot('kimi', 'kimi'),
  slot('antigravity', 'antigravity', { geminiBucketsOnly: true }),
  slot('minimax', 'minimax'),
  slot('grok', 'grok'),
  slot('cursor', 'cursor'),
  slot('copilot', 'copilot', { primaryBucketName: COPILOT_AIC_BUCKET_NAME }),
  slot('zcode', 'zcode'),
  slot('muse', 'muse'),
  slot('deepseek', 'deepseek')
]

const ANTIGRAVITY_GROUP_PREFIX = 'Gemini '

function slot(
  stateKey: ProviderSlotKey,
  provider: ProviderRateLimits['provider'],
  options: Partial<Omit<ProviderSlot, 'stateKey' | 'provider'>> = {}
): ProviderSlot {
  return {
    stateKey,
    provider,
    inactiveKey: null,
    namesKey: null,
    geminiBucketsOnly: false,
    primaryBucketName: null,
    ...options
  }
}

export function normalizeRateLimitProviderId(
  stateKey: ProviderSlotKey
): ProviderRateLimits['provider'] {
  const found = PROVIDER_SLOTS.find((candidate) => candidate.stateKey === stateKey)
  if (!found) {
    throw new Error(`Unknown rate limit slot: ${stateKey}`)
  }
  return found.provider
}

function clampFraction(usedPercent: number): number {
  return Number.isFinite(usedPercent) ? Math.min(1, Math.max(0, usedPercent / 100)) : 0
}

function toWindow(kind: UsageMeterWindowKind, source: RateLimitWindow): UsageMeterWindow {
  return { kind, usedFraction: clampFraction(source.usedPercent), resetsAt: source.resetsAt }
}

function kindOfDuration(windowMinutes: number): UsageMeterWindowKind {
  return windowMinutes >= WEEKLY_WINDOW_MINUTES ? 'week' : 'session'
}

function geminiBucketWindows(limits: ProviderRateLimits): UsageMeterWindow[] {
  const peaks = new Map<UsageMeterWindowKind, UsageMeterWindow>()
  for (const bucket of limits.buckets ?? []) {
    if (!bucket.group?.startsWith(ANTIGRAVITY_GROUP_PREFIX)) {
      continue
    }
    const kind = kindOfDuration(bucket.windowMinutes)
    const candidate = toWindow(kind, bucket)
    const current = peaks.get(kind)
    if (!current || candidate.usedFraction > current.usedFraction) {
      peaks.set(kind, candidate)
    }
  }
  return USAGE_METER_WINDOW_KINDS.flatMap((kind) => peaks.get(kind) ?? [])
}

function plainWindows(limits: ProviderRateLimits): UsageMeterWindow[] {
  const week = limits.weekly ?? limits.monthly ?? null
  return [
    ...(limits.session ? [toWindow('session', limits.session)] : []),
    ...(week ? [toWindow('week', week)] : [])
  ]
}

function primaryBucketWindows(limits: ProviderRateLimits, bucketName: string): UsageMeterWindow[] {
  const bucket = limits.buckets?.find((candidate) => candidate.name === bucketName)
  return bucket ? [toWindow(kindOfDuration(bucket.windowMinutes), bucket)] : []
}

function windowsOf(limits: ProviderRateLimits, providerSlot: ProviderSlot): UsageMeterWindow[] {
  if (providerSlot.primaryBucketName) {
    return primaryBucketWindows(limits, providerSlot.primaryBucketName)
  }
  return providerSlot.geminiBucketsOnly ? geminiBucketWindows(limits) : plainWindows(limits)
}

function entryTitle(
  accountName: string | null,
  provider: ProviderRateLimits['provider'],
  planType: string | null | undefined
): string {
  if (accountName) {
    return accountName
  }
  const plan = formatPlanLabel(planType, provider)
  const providerName = getProviderDisplayName(provider)
  return plan ? `${providerName} ${plan}` : providerName
}

type EntryDraft = Omit<UsageMeterEntry, 'sharesProvider'>

function draftEntry(
  providerSlot: ProviderSlot,
  limits: ProviderRateLimits,
  accountId: string | null,
  active: boolean,
  names?: ManagedAccountDisplayNames
): EntryDraft | null {
  const windows = windowsOf(limits, providerSlot)
  if (windows.length === 0 && (limits.error === null || limits.status === 'unavailable')) {
    return null
  }
  const accountName =
    providerSlot.namesKey && accountId
      ? (getManagedAccountDisplayName(names, providerSlot.namesKey, accountId) ?? null)
      : null
  return {
    key: `${providerSlot.provider}:${accountId ?? 'default'}`,
    provider: providerSlot.provider,
    title: entryTitle(accountName, providerSlot.provider, limits.planType),
    accountName,
    active,
    windows,
    error: limits.error
  }
}

function inactiveDrafts(
  providerSlot: ProviderSlot,
  state: RateLimitState,
  names?: ManagedAccountDisplayNames
): EntryDraft[] {
  const accounts: readonly InactiveAccountUsage[] = providerSlot.inactiveKey
    ? state[providerSlot.inactiveKey]
    : []
  return accounts.flatMap((account) => {
    if (!account.rateLimits) {
      return []
    }
    return draftEntry(providerSlot, account.rateLimits, account.accountId, false, names) ?? []
  })
}

export function projectUsageMeterEntries(
  state: RateLimitState,
  names?: ManagedAccountDisplayNames
): UsageMeterEntry[] {
  return PROVIDER_SLOTS.flatMap((providerSlot) => {
    const limits = state[providerSlot.stateKey]
    const activeDraft = limits
      ? draftEntry(
          providerSlot,
          limits,
          limits.usageMetadata?.readingAccount?.accountId ?? null,
          true,
          names
        )
      : null
    const drafts = [
      ...(activeDraft ? [activeDraft] : []),
      ...inactiveDrafts(providerSlot, state, names)
    ]
    return drafts.map((draft) => ({ ...draft, sharesProvider: drafts.length > 1 }))
  })
}

export function resolveDisplayedWindow(
  windows: readonly UsageMeterWindow[],
  preferred: UsageMeterWindowKind
): DisplayedWindowResolution | null {
  const exact = windows.find((window) => window.kind === preferred)
  if (exact) {
    return { window: exact, isFallback: false }
  }
  const other = windows.find((window) => window.kind !== preferred)
  return other ? { window: other, isFallback: true } : null
}

export function usageMeterLevel(usedFraction: number): UsageMeterLevel {
  if (usedFraction >= USAGE_METER_DANGER_FRACTION) {
    return 'danger'
  }
  return usedFraction >= USAGE_METER_WARNING_FRACTION ? 'warning' : 'accent'
}

export function usageMeterPercent(usedFraction: number): number {
  return Math.round(usedFraction * 100)
}

function orderKeys(keys: readonly string[], savedOrder: readonly string[]): string[] {
  const rank = new Map(savedOrder.map((key, index) => [key, index]))
  return keys
    .map((key, index) => ({ key, index }))
    .sort((a, b) => {
      const rankA = rank.get(a.key) ?? Number.POSITIVE_INFINITY
      const rankB = rank.get(b.key) ?? Number.POSITIVE_INFINITY
      return rankA === rankB ? a.index - b.index : rankA - rankB
    })
    .map(({ key }) => key)
}

export function orderUsageMeterEntries(
  entries: readonly UsageMeterEntry[],
  savedOrder: readonly string[]
): UsageMeterEntry[] {
  const byKey = new Map(entries.map((entry) => [entry.key, entry]))
  return orderKeys(
    entries.map((entry) => entry.key),
    savedOrder
  ).flatMap((key) => byKey.get(key) ?? [])
}

export function moveUsageMeterKey(
  savedOrder: readonly string[],
  visibleKeys: readonly string[],
  key: string,
  to: number
): string[] {
  const visible = orderKeys(visibleKeys, savedOrder)
  const from = visible.indexOf(key)
  if (from === -1) {
    return [...savedOrder]
  }
  visible.splice(from, 1)
  visible.splice(Math.min(Math.max(to, 0), visible.length), 0, key)
  const visibleSet = new Set(visible)
  return [...visible, ...savedOrder.filter((saved) => !visibleSet.has(saved))]
}

export function usageMeterRowHeight(entry: UsageMeterEntry): number {
  const { padding, name, meter, meterGap } = USAGE_METER_ROW_METRICS
  const slots = Math.max(entry.windows.length, 1)
  return padding * 2 + name + slots * (meterGap + meter)
}

export function usageMeterPanelHeight(entries: readonly UsageMeterEntry[]): number {
  const visible = entries.slice(0, USAGE_METER_VISIBLE_ROWS)
  const gaps = Math.max(visible.length - 1, 0) * USAGE_METER_ROW_METRICS.listGap
  return visible.reduce((height, entry) => height + usageMeterRowHeight(entry), gaps)
}
