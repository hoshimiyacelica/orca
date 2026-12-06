import { forwardRef, useMemo } from 'react'
import { NativeChatTextAttachmentScope } from '@/components/native-chat/media/text/NativeChatTextAttachments'
import { NativeChatComposerPane } from '@/components/native-chat/composer/NativeChatComposerPane'
import type {
  NativeChatComposerHandle,
  NativeChatComposerProps
} from '@/components/native-chat/composer/native-chat-composer-types'
import {
  NativeChatComposerPillContext,
  type NativeChatComposerPillState
} from '@/components/native-chat/composer/native-chat-composer-pill-state'

export const NativeChatComposer = forwardRef<NativeChatComposerHandle, NativeChatComposerProps>(
  function NativeChatComposer(props, ref): React.JSX.Element {
    const conversationStarted = (props.recallSource?.messages.length ?? 0) > 0
    const transport = props.structuredTransport
    const environmentId = transport ? transport.runtimeEnvironmentId : undefined
    const pillState = useMemo<NativeChatComposerPillState>(
      () => ({
        conversationStarted,
        accountHost:
          environmentId === undefined
            ? null
            : environmentId === null
              ? { kind: 'local' }
              : { kind: 'environment', environmentId }
      }),
      [conversationStarted, environmentId]
    )
    return (
      <NativeChatComposerPillContext.Provider value={pillState}>
        <NativeChatTextAttachmentScope enabled={Boolean(transport)}>
          <NativeChatComposerPane {...props} ref={ref} />
        </NativeChatTextAttachmentScope>
      </NativeChatComposerPillContext.Provider>
    )
  }
)
