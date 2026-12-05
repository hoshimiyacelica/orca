import { useAppStore } from '@/store'
import type { AppState } from '@/store/types'
import { setShowSleepingWorkspacesKeepingActiveRow } from '@/components/sidebar/worktree-list/controls/sleeping-workspaces-visibility'

export type SidebarHideFilterId =
  | 'sleeping'
  | 'defaultBranch'
  | 'automation'
  | 'cli'
  | 'otherClients'
  | 'detachedHead'
  | 'bot'

export type SidebarHideFilter = Readonly<{
  id: SidebarHideFilterId
  labelKey: string
  label: string
  noticeKey: string
  notice: string
  isActive: (state: AppState) => boolean
  apply: (hide: boolean) => void
}>

const store = (): AppState => useAppStore.getState()

export const SIDEBAR_HIDE_FILTERS: readonly SidebarHideFilter[] = [
  {
    id: 'sleeping',
    labelKey: 'overrides.sidebarChats.hideSleeping',
    label: 'Sleeping',
    noticeKey: 'overrides.sidebarChats.noticeSleeping',
    notice: 'sleeping',
    isActive: (state) => !state.showSleepingWorkspaces,
    apply: (hide) => setShowSleepingWorkspacesKeepingActiveRow(!hide)
  },
  {
    id: 'defaultBranch',
    labelKey: 'overrides.sidebarChats.hideDefaultBranch',
    label: 'Default branch',
    noticeKey: 'overrides.sidebarChats.noticeDefaultBranch',
    notice: 'default branch',
    isActive: (state) => state.hideDefaultBranchWorkspace,
    apply: (hide) => store().setHideDefaultBranchWorkspace(hide)
  },
  {
    id: 'automation',
    labelKey: 'overrides.sidebarChats.hideAutomation',
    label: 'Created by automation',
    noticeKey: 'overrides.sidebarChats.noticeAutomation',
    notice: 'automation-created',
    isActive: (state) => state.hideAutomationGeneratedWorkspaces,
    apply: (hide) => store().setHideAutomationGeneratedWorkspaces(hide)
  },
  {
    id: 'cli',
    labelKey: 'overrides.sidebarChats.hideCli',
    label: 'Created by CLI',
    noticeKey: 'overrides.sidebarChats.noticeCli',
    notice: 'CLI-created',
    isActive: (state) => state.hideCliCreatedWorkspaces,
    apply: (hide) => store().setHideCliCreatedWorkspaces(hide)
  },
  {
    id: 'otherClients',
    labelKey: 'overrides.sidebarChats.hideOtherClients',
    label: 'Other clients',
    noticeKey: 'overrides.sidebarChats.noticeOtherClients',
    notice: 'other-client',
    isActive: (state) => state.hideWorkspacesFromOtherDevices,
    apply: (hide) => store().setHideWorkspacesFromOtherDevices(hide)
  },
  {
    id: 'detachedHead',
    labelKey: 'overrides.sidebarChats.hideDetachedHead',
    label: 'Detached HEAD',
    noticeKey: 'overrides.sidebarChats.noticeDetachedHead',
    notice: 'detached HEAD',
    isActive: (state) => state.hideDetachedHeadWorkspaces,
    apply: (hide) => store().setHideDetachedHeadWorkspaces(hide)
  },
  {
    id: 'bot',
    labelKey: 'overrides.sidebarChats.hideBot',
    label: 'Created by bots',
    noticeKey: 'overrides.sidebarChats.noticeBot',
    notice: 'bot-created',
    isActive: (state) => state.hideBotCreatedWorkspaces,
    apply: (hide) => store().setHideBotCreatedWorkspaces(hide)
  }
]

export function activeHideFilterIds(state: AppState): string {
  return SIDEBAR_HIDE_FILTERS.filter((filter) => filter.isActive(state))
    .map((filter) => filter.id)
    .join(',')
}
