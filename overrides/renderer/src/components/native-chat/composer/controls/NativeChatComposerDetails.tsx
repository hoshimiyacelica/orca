import type { ComponentProps } from 'react'
import { useAppStore } from '@/store'
import { NativeChatComposerWorkspace } from '@/components/native-chat/composer/controls/NativeChatComposerWorkspace'
import { NativeChatComposerSessionStats } from '@/components/native-chat/composer/controls/NativeChatComposerSessionStats'
import type { NativeChatComposerWorkspaceTarget } from '@/components/native-chat/composer/controls/native-chat-composer-workspace'
import type { NativeChatStructuredComposerTransport } from '@/components/native-chat/composer/submit/native-chat-structured-composer-transport'
import { NativeChatContextUsageRing } from '@/components/native-chat/usage/NativeChatContextUsageRing'
import { useNativeChatContextUsageSummary } from '@/components/native-chat/usage/use-native-chat-context-usage-summary'

const WARNING_PERCENTAGE = 75
const CRITICAL_PERCENTAGE = 90

const RING_SHAPE =
  '[&_svg]:size-3 [&_circle:first-child]:stroke-[#ffffff2e] [&_circle:first-child]:opacity-100'
const RING_WARNING = '[&[data-warning]_button]:text-status-warning'

function isStructuredTransport(
  target: NativeChatComposerWorkspaceTarget | undefined
): target is NativeChatStructuredComposerTransport {
  return target !== undefined && 'send' in target
}

export function NativeChatComposerDetails(
  props: ComponentProps<typeof NativeChatComposerWorkspace>
): React.JSX.Element | null {
  const shown = useAppStore((state) => state.settings?.nativeChatComposerDetails === true)
  const structuredTransport = isStructuredTransport(props.structuredTransport)
    ? props.structuredTransport
    : undefined
  const usage = useNativeChatContextUsageSummary(structuredTransport)
  if (!shown) {
    return null
  }
  const warning =
    usage !== null &&
    usage.percentage >= WARNING_PERCENTAGE &&
    usage.percentage < CRITICAL_PERCENTAGE
  return (
    <div className="mt-2 flex h-7 min-w-0 shrink-0 items-center gap-2">
      <div className="min-w-0 flex-1 [&>div]:mt-0">
        <NativeChatComposerWorkspace {...props} />
      </div>
      <div className="flex min-w-0 shrink items-center gap-0.5 pr-2">
        <NativeChatComposerSessionStats structuredTransport={structuredTransport} />
        {usage ? (
          <div data-warning={warning ? '' : undefined} className={`${RING_SHAPE} ${RING_WARNING}`}>
            <NativeChatContextUsageRing usage={usage} />
          </div>
        ) : null}
        {usage ? (
          <span
            data-composer-stat="context"
            className="pr-1 text-[12px] tabular-nums text-muted-foreground"
          >
            {usage.percentage}%
          </span>
        ) : null}
      </div>
    </div>
  )
}
