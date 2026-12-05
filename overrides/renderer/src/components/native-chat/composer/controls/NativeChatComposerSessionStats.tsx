import { Database, Gauge } from 'lucide-react'
import { useTranslate } from '@/i18n/use-translate'
import {
  NativeChatComposerStatPill,
  type NativeChatComposerStatRow
} from '@/components/native-chat/composer/controls/NativeChatComposerStatPill'
import type { NativeChatStructuredComposerTransport } from '@/components/native-chat/composer/submit/native-chat-structured-composer-transport'
import {
  useNativeChatSessionStats,
  type NativeChatSessionStats
} from '@/components/native-chat/usage/use-native-chat-session-stats'
import { formatContextTokenCount } from '@shared/native-chat/native-chat-context-usage-summary'
import '@/i18n/ja-overrides-catalog'

type Translate = ReturnType<typeof useTranslate>

const exactCount = new Intl.NumberFormat()

function cacheHitPercent(ratio: number): string {
  if (ratio >= 1) {
    return '100'
  }
  for (let digits = 0; digits < 4; digits += 1) {
    const text = (ratio * 100).toFixed(digits)
    if (Number(text) < 100) {
      return text
    }
  }
  return '99.99'
}

function formatDuration(ms: number, t: Translate): string {
  const seconds = ms / 1_000
  if (seconds < 60) {
    return t('overrides.composerMetrics.secondsDuration', '{{seconds}}s', {
      seconds: String(Math.round(seconds * 10) / 10)
    })
  }
  const whole = Math.round(seconds)
  return t('overrides.composerMetrics.minutesDuration', '{{minutes}}m{{seconds}}s', {
    minutes: String(Math.floor(whole / 60)),
    seconds: String(whole % 60)
  })
}

function tokenCount(amount: string, t: Translate): string {
  return t('overrides.composerMetrics.tokens', '{{amount}} tokens', { amount })
}

function ActivityPill({ stats, t }: { stats: NativeChatSessionStats; t: Translate }) {
  const turns = t('overrides.composerMetrics.turns', '{{count}} turns', {
    count: stats.turns
  })
  const readings =
    stats.responses === null
      ? [turns]
      : [
          turns,
          t('overrides.composerMetrics.steps', '{{count}} steps', {
            count: stats.responses
          })
        ]
  const rows: NativeChatComposerStatRow[] =
    stats.durationMs > 0
      ? [
          {
            label: t('overrides.composerMetrics.turnTime', 'Turn time'),
            value: formatDuration(stats.durationMs, t)
          }
        ]
      : []
  return (
    <NativeChatComposerStatPill
      stat="activity"
      icon={<Gauge aria-hidden />}
      readings={readings}
      title={t('overrides.composerMetrics.activityTitle', 'Activity')}
      titleValue={readings.join(' · ')}
      rows={rows}
      note={t('overrides.composerMetrics.loadedTurnsNote', 'Totals of the loaded turns.')}
    />
  )
}

function UsagePill({ stats, t }: { stats: NativeChatSessionStats; t: Translate }) {
  const { usage } = stats
  const cacheHit = stats.cacheHitRatio === null ? null : cacheHitPercent(stats.cacheHitRatio)
  const total = tokenCount(formatContextTokenCount(stats.totalTokens), t)
  const readings =
    cacheHit === null
      ? [total]
      : [
          total,
          t('overrides.composerMetrics.cacheHit', 'Cache {{percent}}%', { percent: cacheHit })
        ]
  const exact = (value: number): string => tokenCount(exactCount.format(value), t)
  const rows: NativeChatComposerStatRow[] = [
    ...(cacheHit === null
      ? []
      : [
          { label: t('overrides.composerMetrics.cacheHitRow', 'Cache hit'), value: `${cacheHit}%` }
        ]),
    { label: t('overrides.composerMetrics.input', 'Input'), value: exact(usage.inputTokens) },
    {
      label: t('overrides.composerMetrics.cacheRead', 'Cache read'),
      value: exact(usage.cacheReadInputTokens)
    },
    ...(usage.cacheCreationInputTokens === 0
      ? []
      : [
          {
            label: t('overrides.composerMetrics.cacheWrite', 'Cache write'),
            value: exact(usage.cacheCreationInputTokens)
          }
        ]),
    { label: t('overrides.composerMetrics.output', 'Output'), value: exact(usage.outputTokens) }
  ]
  return (
    <NativeChatComposerStatPill
      stat="usage"
      icon={<Database aria-hidden />}
      readings={readings}
      title={t('overrides.composerMetrics.usageTitle', 'Token usage')}
      titleValue={exact(stats.totalTokens)}
      rows={rows}
      note={t('overrides.composerMetrics.loadedTurnsNote', 'Totals of the loaded turns.')}
    />
  )
}

export function NativeChatComposerSessionStats({
  structuredTransport
}: {
  structuredTransport: NativeChatStructuredComposerTransport | undefined
}): React.JSX.Element | null {
  const t = useTranslate()
  const stats = useNativeChatSessionStats(structuredTransport)
  if (!stats || stats.totalTokens === 0) {
    return null
  }
  return (
    <>
      <ActivityPill stats={stats} t={t} />
      <UsagePill stats={stats} t={t} />
    </>
  )
}
