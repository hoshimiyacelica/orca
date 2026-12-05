import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip'
import { useTranslate } from '@/i18n/use-translate'
import { useNativeChatCacheHitRate } from '@/components/native-chat/usage/use-native-chat-cache-hit-rate'
import type { NativeChatStructuredComposerTransport } from '@/components/native-chat/composer/submit/native-chat-structured-composer-transport'
import '@/i18n/ja-overrides-catalog'

export function NativeChatComposerCacheHitRate({
  structuredTransport
}: {
  structuredTransport: NativeChatStructuredComposerTransport | undefined
}): React.JSX.Element | null {
  const t = useTranslate()
  const rate = useNativeChatCacheHitRate(structuredTransport)
  if (!rate) {
    return null
  }
  const percent = String(Math.round(Math.min(Math.max(rate.ratio, 0), 1) * 100))
  const tooltip: Record<'turn' | 'response', string> = {
    turn: t('overrides.composerMetrics.cacheHitRateTurn', 'Cache hit rate of the whole last turn'),
    response: t(
      'overrides.composerMetrics.cacheHitRateResponse',
      'Cache hit rate of the last response'
    )
  }
  return (
    <Tooltip>
      <TooltipTrigger asChild>
        <span
          data-native-chat-cache-hit-rate={percent}
          className="text-[12px] leading-4 whitespace-nowrap tabular-nums text-muted-foreground"
        >
          {t('overrides.composerMetrics.cacheHitRate', 'Cache {{percent}}%', {
            percent
          })}
        </span>
      </TooltipTrigger>
      <TooltipContent side="top" sideOffset={4}>
        {tooltip[rate.scope]}
      </TooltipContent>
    </Tooltip>
  )
}
