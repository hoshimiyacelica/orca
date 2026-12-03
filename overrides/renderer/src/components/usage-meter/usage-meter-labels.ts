import type { Translate } from '@/i18n/use-translate'
import {
  USAGE_METER_WINDOW_KINDS,
  type UsageMeterWindowKind
} from '@/components/usage-meter/usage-meter-model'

export const USAGE_METER_WINDOW_LABEL_KEYS: Readonly<
  Record<UsageMeterWindowKind, { key: string; fallback: string }>
> = {
  session: { key: 'auto.components.status.bar.tooltip.94038ad2fa', fallback: 'Session' },
  week: { key: 'auto.components.status.bar.tooltip.252c096536', fallback: 'Weekly' }
}

export function usageMeterWindowLabel(kind: UsageMeterWindowKind, t: Translate): string {
  const { key, fallback } = USAGE_METER_WINDOW_LABEL_KEYS[kind]
  return t(key, fallback)
}

const HOUR_MS = 3_600_000
const CLOCK_HORIZON_MS = 22 * HOUR_MS
const WEEKDAY_HORIZON_MS = 7 * 24 * HOUR_MS

function resetWhenFormat(leftMs: number): Intl.DateTimeFormatOptions {
  if (leftMs < CLOCK_HORIZON_MS) {
    return { hour: 'numeric', minute: '2-digit' }
  }
  return leftMs < WEEKDAY_HORIZON_MS ? { weekday: 'short' } : { month: 'short', day: 'numeric' }
}

export function formatUsageMeterResetAt(
  resetsAt: number | null,
  now: number,
  intlLocale: string,
  t: Translate
): string {
  if (resetsAt === null || !Number.isFinite(resetsAt)) {
    return ''
  }
  const leftMs = resetsAt - now
  if (leftMs < 60_000) {
    return t('auto.components.status.bar.InlineUsageBars.resetsNow', 'resets now')
  }
  const when = new Intl.DateTimeFormat(intlLocale, resetWhenFormat(leftMs)).format(resetsAt)
  return t('auto.components.settings.CursorAccountsSection.resets', 'Resets {{when}}', { when })
}

export function usageMeterWindowChoices(t: Translate): readonly {
  kind: UsageMeterWindowKind
  label: string
}[] {
  return USAGE_METER_WINDOW_KINDS.map((kind) => ({ kind, label: usageMeterWindowLabel(kind, t) }))
}
