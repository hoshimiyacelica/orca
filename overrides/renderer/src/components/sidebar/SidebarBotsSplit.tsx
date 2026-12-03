import type {
  SidebarBotsSplit as UpstreamSidebarBotsSplit,
  SidebarProjectsListSlot as UpstreamSidebarProjectsListSlot
} from '@upstream/components/sidebar/SidebarBotsSplit'

export {
  measureSidebarBotsMaxHeight,
  holdSidebarBotsHeightForSearch
} from '@upstream/components/sidebar/SidebarBotsSplit'

export const SidebarBotsSplit: typeof UpstreamSidebarBotsSplit = () => <div hidden />

export const SidebarProjectsListSlot: typeof UpstreamSidebarProjectsListSlot = ({ children }) => (
  <div data-sidebar-projects-list="" className="flex min-h-0 flex-1 flex-col">
    {children}
  </div>
)
