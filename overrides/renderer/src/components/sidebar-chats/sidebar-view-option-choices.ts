import type { WorkspaceGroupBy } from '@shared/workspace-view/workspace-view-options'
import type { ProjectOrderBy } from '@shared/ui-chrome/ui-chrome-types'
import type { SidebarRowFields } from '@/components/sidebar-chats/sidebar-chat-rows'
import type { SidebarChatSort } from '@/components/sidebar-chats/sidebar-chat-groups'

type Choice<Id extends string> = Readonly<{ id: Id; labelKey: string; label: string }>

export const ORGANIZE_CHOICES = [
  { id: 'repo', labelKey: 'overrides.sidebarChats.organizeProject', label: 'Project' },
  { id: 'workspace-status', labelKey: 'overrides.sidebarChats.organizeStatus', label: 'Status' },
  { id: 'pr-status', labelKey: 'overrides.sidebarChats.organizePullRequest', label: 'PR status' },
  { id: 'none', labelKey: 'overrides.sidebarChats.organizeNone', label: 'None' }
] as const satisfies readonly Choice<WorkspaceGroupBy>[]

export const SORT_CHOICES = [
  { id: 'recent', labelKey: 'overrides.sidebarChats.sortRecent', label: 'Last updated' },
  { id: 'name', labelKey: 'overrides.sidebarChats.sortName', label: 'Name' },
  { id: 'manual', labelKey: 'overrides.sidebarChats.sortManual', label: 'Manual' }
] as const satisfies readonly Choice<SidebarChatSort>[]

export const PROJECT_ORDER_CHOICES = [
  { id: 'manual', labelKey: 'overrides.sidebarChats.projectOrderManual', label: 'Manual' },
  { id: 'recent', labelKey: 'overrides.sidebarChats.projectOrderRecent', label: 'Recent activity' }
] as const satisfies readonly Choice<ProjectOrderBy>[]

export const ROW_FIELD_CHOICES = [
  {
    id: 'branch',
    labelKey: 'overrides.sidebarChats.fieldBranch',
    label: 'Branch / folder path'
  },
  { id: 'pr', labelKey: 'overrides.sidebarChats.fieldPullRequest', label: 'Pull request' },
  { id: 'agent', labelKey: 'overrides.sidebarChats.fieldAgent', label: 'Agent' },
  { id: 'location', labelKey: 'overrides.sidebarChats.fieldLocation', label: 'Location' }
] as const satisfies readonly Choice<keyof SidebarRowFields>[]
