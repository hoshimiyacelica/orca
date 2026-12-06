import { createContext, useContext, type ComponentProps, type ReactElement } from 'react'
import {
  ProviderDetailsMenu as UpstreamProviderDetailsMenu,
  useStatusBarMenuFocusHandoff
} from '@upstream/components/status-bar/usage/ProviderDetailsMenu'

export { useStatusBarMenuFocusHandoff }

export type ProviderDetailsTriggerRender = (state: {
  accountLabel?: string
  ariaLabel: string
}) => ReactElement

export const ProviderDetailsTriggerContext = createContext<ProviderDetailsTriggerRender | null>(
  null
)

export function ProviderDetailsMenu(
  props: ComponentProps<typeof UpstreamProviderDetailsMenu>
): React.JSX.Element {
  const renderTrigger = useContext(ProviderDetailsTriggerContext)
  const trigger =
    renderTrigger && !props.asSubmenu
      ? renderTrigger({ accountLabel: props.accountLabel, ariaLabel: props.ariaLabel })
      : props.trigger
  return <UpstreamProviderDetailsMenu {...props} trigger={trigger} />
}
