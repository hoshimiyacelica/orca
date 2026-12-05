import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip'
import { useTranslate } from '@/i18n/use-translate'
import { cn } from '@/lib/class-names'
import {
  contextUsageRingReadout,
  type NativeChatContextUsageSummary
} from '@shared/native-chat/native-chat-context-usage-summary'

const RING_SIZE = 12
const RING_STROKE = 1.5
const RING_RADIUS = 5.25
const RING_CIRCUMFERENCE = 2 * Math.PI * RING_RADIUS
const WARNING_PERCENTAGE = 75
const CRITICAL_PERCENTAGE = 90

function ringToneClass(percentage: number): string {
  if (percentage >= CRITICAL_PERCENTAGE) {
    return 'text-destructive'
  }
  if (percentage >= WARNING_PERCENTAGE) {
    return 'text-status-warning'
  }
  return 'text-muted-foreground'
}

export function NativeChatComposerContextRing({
  usage
}: {
  usage: NativeChatContextUsageSummary
}): React.JSX.Element {
  const t = useTranslate()
  const { filled, tokens } = contextUsageRingReadout(usage)
  const percent = String(usage.percentage)
  const label = tokens
    ? t(
        'components.native-chat.contextUsage.label',
        'Context {{used}} of {{window}} tokens, {{percent}}% used',
        { ...tokens, percent }
      )
    : t('components.native-chat.contextUsage.percentLabel', 'Context {{percent}}% used', {
        percent
      })
  return (
    <Tooltip>
      <TooltipTrigger asChild>
        <span
          role="img"
          aria-label={label}
          data-native-chat-context-usage={usage.percentage}
          data-native-chat-context-usage-estimated={usage.estimated ? 'true' : undefined}
          className={cn('flex size-7 items-center justify-center', ringToneClass(usage.percentage))}
        >
          <svg
            width={RING_SIZE}
            height={RING_SIZE}
            viewBox={`0 0 ${RING_SIZE} ${RING_SIZE}`}
            aria-hidden="true"
            className="-rotate-90"
          >
            <circle
              cx={RING_SIZE / 2}
              cy={RING_SIZE / 2}
              r={RING_RADIUS}
              fill="none"
              stroke="#ffffff2e"
              strokeWidth={RING_STROKE}
            />
            <circle
              cx={RING_SIZE / 2}
              cy={RING_SIZE / 2}
              r={RING_RADIUS}
              fill="none"
              stroke="currentColor"
              strokeWidth={RING_STROKE}
              strokeLinecap="round"
              strokeDasharray={RING_CIRCUMFERENCE}
              strokeDashoffset={RING_CIRCUMFERENCE * (1 - filled / 100)}
            />
          </svg>
        </span>
      </TooltipTrigger>
      <TooltipContent side="top" sideOffset={4}>
        {label}
      </TooltipContent>
    </Tooltip>
  )
}
