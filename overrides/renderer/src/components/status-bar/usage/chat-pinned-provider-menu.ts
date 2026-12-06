import { createContext, type ComponentProps, type ReactElement } from 'react'
import type { ProviderDetailsMenu as UpstreamProviderDetailsMenu } from '@upstream/components/status-bar/usage/ProviderDetailsMenu'

export type ProviderDetailsMenuProps = ComponentProps<typeof UpstreamProviderDetailsMenu>

export type ProviderDetailsTriggerRender = (state: {
  accountLabel?: string
  ariaLabel: string
}) => ReactElement

export const ChatPinnedProviderMenuContext = createContext<ProviderDetailsTriggerRender | null>(
  null
)

export function chatPinnedMenuProps(
  props: ProviderDetailsMenuProps,
  renderTrigger: ProviderDetailsTriggerRender | null
): ProviderDetailsMenuProps {
  if (!renderTrigger || props.asSubmenu) {
    return props
  }
  return {
    ...props,
    trigger: renderTrigger({ accountLabel: props.accountLabel, ariaLabel: props.ariaLabel }),
    topContent: undefined
  }
}
