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
  notice: Readonly<{ key: string; text: string }> | null
  isActive: (state: AppState) => boolean
  apply: (hide: boolean) => void
}>

const store = (): AppState => useAppStore.getState()

export const SIDEBAR_HIDE_FILTERS: readonly SidebarHideFilter[] = [
  {
    id: 'sleeping',
    labelKey: 'overrides.sidebarChats.hideSleeping',
    label: 'Sleeping',
    notice: { key: 'overrides.sidebarChats.noticeSleeping', text: 'sleeping' },
    isActive: (state) => !state.showSleepingWorkspaces,
    apply: (hide) => setShowSleepingWorkspacesKeepingActiveRow(!hide)
  },
  {
    id: 'defaultBranch',
    labelKey: 'overrides.sidebarChats.hideDefaultBranch',
    label: 'Default branch',
    notice: { key: 'overrides.sidebarChats.noticeDefaultBranch', text: 'default branch' },
    isActive: (state) => state.hideDefaultBranchWorkspace,
    apply: (hide) => store().setHideDefaultBranchWorkspace(hide)
  },
  {
    id: 'automation',
    labelKey: 'overrides.sidebarChats.hideAutomation',
    label: 'Created by automation',
    notice: { key: 'overrides.sidebarChats.noticeAutomation', text: 'automation-created' },
    isActive: (state) => state.hideAutomationGeneratedWorkspaces,
    apply: (hide) => store().setHideAutomationGeneratedWorkspaces(hide)
  },
  {
    id: 'cli',
    labelKey: 'overrides.sidebarChats.hideCli',
    label: 'Created by CLI',
    notice: { key: 'overrides.sidebarChats.noticeCli', text: 'CLI-created' },
    isActive: (state) => state.hideCliCreatedWorkspaces,
    apply: (hide) => store().setHideCliCreatedWorkspaces(hide)
  },
  {
    id: 'otherClients',
    labelKey: 'overrides.sidebarChats.hideOtherClients',
    label: 'Other clients',
    notice: { key: 'overrides.sidebarChats.noticeOtherClients', text: 'other-client' },
    isActive: (state) => state.hideWorkspacesFromOtherDevices,
    apply: (hide) => store().setHideWorkspacesFromOtherDevices(hide)
  },
  {
    id: 'detachedHead',
    labelKey: 'overrides.sidebarChats.hideDetachedHead',
    label: 'Detached HEAD',
    notice: { key: 'overrides.sidebarChats.noticeDetachedHead', text: 'detached HEAD' },
    isActive: (state) => state.hideDetachedHeadWorkspaces,
    apply: (hide) => store().setHideDetachedHeadWorkspaces(hide)
  },
  {
    id: 'bot',
    labelKey: 'overrides.sidebarChats.hideBot',
    label: 'Created by bots',
    notice: null,
    isActive: (state) => state.hideBotCreatedWorkspaces,
    apply: (hide) => store().setHideBotCreatedWorkspaces(hide)
  }
]

export function activeHideFilterIds(state: AppState): string {
  return SIDEBAR_HIDE_FILTERS.filter((filter) => filter.isActive(state))
    .map((filter) => filter.id)
    .join(',')
}

export function announcedHideFilters(activeIds: string): readonly SidebarHideFilter[] {
  const active = new Set(activeIds.split(','))
  return SIDEBAR_HIDE_FILTERS.filter((filter) => filter.notice !== null && active.has(filter.id))
}

export function showHiddenWorkspaces(filters: readonly SidebarHideFilter[]): void {
  for (const filter of filters) {
    filter.apply(false)
  }
}
