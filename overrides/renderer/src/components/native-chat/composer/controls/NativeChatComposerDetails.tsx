import type { ComponentProps } from 'react'
import { useAppStore } from '@/store'
import { NativeChatComposerWorkspace } from '@/components/native-chat/composer/controls/NativeChatComposerWorkspace'
import { NativeChatComposerCacheHitRate } from '@/components/native-chat/composer/controls/NativeChatComposerCacheHitRate'
import { NativeChatComposerContextRing } from '@/components/native-chat/composer/controls/NativeChatComposerContextRing'
import type { NativeChatComposerWorkspaceTarget } from '@/components/native-chat/composer/controls/native-chat-composer-workspace'
import type { NativeChatStructuredComposerTransport } from '@/components/native-chat/composer/submit/native-chat-structured-composer-transport'
import { useNativeChatContextUsageSummary } from '@/components/native-chat/usage/use-native-chat-context-usage-summary'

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
  return (
    <div className="mt-2 flex h-7 min-w-0 shrink-0 items-center gap-2">
      <div className="min-w-0 flex-1 [&>div]:mt-0">
        <NativeChatComposerWorkspace {...props} />
      </div>
      <div className="flex shrink-0 items-center gap-1 pr-2">
        <NativeChatComposerCacheHitRate structuredTransport={structuredTransport} />
        {usage ? <NativeChatComposerContextRing usage={usage} /> : null}
      </div>
    </div>
  )
}
