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

function isSameLocalDay(a: Date, b: Date): boolean {
  return (
    a.getFullYear() === b.getFullYear() &&
    a.getMonth() === b.getMonth() &&
    a.getDate() === b.getDate()
  )
}

export function formatUsageMeterResetAt(
  resetsAt: number | null,
  now: number,
  intlLocale: string,
  t: Translate
): string | null {
  if (resetsAt === null || !Number.isFinite(resetsAt)) {
    return null
  }
  if (resetsAt <= now) {
    return t('auto.components.status.bar.InlineUsageBars.resetsNow', 'resets now')
  }
  const at = new Date(resetsAt)
  const format = isSameLocalDay(at, new Date(now))
    ? new Intl.DateTimeFormat(intlLocale, { hour: 'numeric', minute: '2-digit' })
    : new Intl.DateTimeFormat(intlLocale, {
        month: 'numeric',
        day: 'numeric',
        hour: 'numeric',
        minute: '2-digit'
      })
  return t('auto.components.settings.CursorAccountsSection.resets', 'Resets {{when}}', {
    when: format.format(at)
  })
}

export function usageMeterWindowChoices(t: Translate): readonly {
  kind: UsageMeterWindowKind
  label: string
}[] {
  return USAGE_METER_WINDOW_KINDS.map((kind) => ({ kind, label: usageMeterWindowLabel(kind, t) }))
}
