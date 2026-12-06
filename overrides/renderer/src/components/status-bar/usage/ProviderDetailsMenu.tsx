import { useContext } from 'react'
import {
  ProviderDetailsMenu as UpstreamProviderDetailsMenu,
  useStatusBarMenuFocusHandoff
} from '@upstream/components/status-bar/usage/ProviderDetailsMenu'
import {
  ChatPinnedProviderMenuContext,
  chatPinnedMenuProps,
  type ProviderDetailsMenuProps
} from '@/components/status-bar/usage/chat-pinned-provider-menu'

export { useStatusBarMenuFocusHandoff }

export function ProviderDetailsMenu(props: ProviderDetailsMenuProps): React.JSX.Element {
  const renderTrigger = useContext(ChatPinnedProviderMenuContext)
  return <UpstreamProviderDetailsMenu {...chatPinnedMenuProps(props, renderTrigger)} />
}
