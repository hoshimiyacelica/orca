import type { Translate } from '@/i18n/use-translate'

const MINUTE_MS = 60_000
const HOUR_MS = 60 * MINUTE_MS
const DAY_MS = 24 * HOUR_MS

export function relativeTimeLabel(timestamp: number, now: number, t: Translate): string {
  const elapsed = Math.max(0, now - timestamp)
  if (elapsed < MINUTE_MS) {
    return t('overrides.sidebarChats.justNow', 'Just now')
  }
  if (elapsed < HOUR_MS) {
    return t('overrides.sidebarChats.minutesAgo', '{{n}}m ago', {
      n: Math.floor(elapsed / MINUTE_MS)
    })
  }
  if (elapsed < DAY_MS) {
    return t('overrides.sidebarChats.hoursAgo', '{{n}}h ago', {
      n: Math.floor(elapsed / HOUR_MS)
    })
  }
  const days = Math.floor(elapsed / DAY_MS)
  return days === 1
    ? t('overrides.sidebarChats.yesterday', 'Yesterday')
    : t('overrides.sidebarChats.daysAgo', '{{n}}d ago', { n: days })
}
