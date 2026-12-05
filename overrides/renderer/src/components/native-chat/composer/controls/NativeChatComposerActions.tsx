import { memo } from 'react'
import {
  NativeChatComposerActions as UpstreamNativeChatComposerActions,
  type NativeChatComposerActionsProps
} from '@upstream/components/native-chat/composer/controls/NativeChatComposerActions'

export type { NativeChatComposerActionsProps }

export const NativeChatComposerActions = memo(function NativeChatComposerActions(
  props: NativeChatComposerActionsProps
): React.JSX.Element {
  return <UpstreamNativeChatComposerActions {...props} contextUsage={null} />
})
