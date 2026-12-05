import type { WorkspaceGroupBy } from '@shared/workspace-view/workspace-view-options'
import type { ProjectOrderBy } from '@shared/ui-chrome/ui-chrome-types'
import type { WorkspaceStatusDefinition } from '@shared/worktree/types'
import {
  inboxStatusOf,
  topInboxStatus,
  type InboxStatus,
  type SidebarChatRow,
  type SidebarProject,
  type SidebarRowFields,
  type StructuredThreadAddress
} from '@/components/sidebar-chats/sidebar-chat-rows'
import {
  sidebarChatRowLines,
  type SidebarChatRowLines
} from '@/components/sidebar-chats/sidebar-chat-row-lines'
import {
  buildActivitySections,
  isRowCompleted,
  type ActivityPeriod,
  type SidebarChatDoneRecord,
  type SidebarSectionId
} from '@/components/sidebar-chats/sidebar-chat-projections'
import {
  groupSidebarChatRows,
  sortSidebarChatRows,
  type SidebarChatGroup,
  type SidebarChatSort
} from '@/components/sidebar-chats/sidebar-chat-groups'
import type { SidebarChatView } from '@/components/sidebar-chats/sidebar-chats-view-state'

export const GROUP_ROW_LIMIT = 5

export type SidebarListNode =
  | Readonly<{
      kind: 'section'
      id: SidebarSectionId
      open: boolean
      rowCount: number
      children: readonly SidebarListNode[]
    }>
  | Readonly<{
      kind: 'group'
      group: SidebarChatGroup
      open: boolean
      rowCount: number
      collapsedStatus: InboxStatus | null
      children: readonly SidebarListNode[]
    }>
  | Readonly<{ kind: 'row'; row: SidebarChatRow; lines: SidebarChatRowLines; completed: boolean }>
  | Readonly<{ kind: 'pager'; groupId: string; hiddenCount: number; expanded: boolean }>

export type SidebarOrganize = Readonly<{
  groupBy: WorkspaceGroupBy
  splitByWorktree: boolean
  sort: SidebarChatSort
  projectOrder: ProjectOrderBy
}>

export type SidebarListPlanInput = Readonly<{
  view: SidebarChatView
  rows: readonly SidebarChatRow[]
  done: SidebarChatDoneRecord
  shownPeriods: ReadonlySet<ActivityPeriod>
  sectionOpen: Readonly<Record<SidebarSectionId, boolean>>
  collapsedGroups: ReadonlySet<string>
  expandedGroups: ReadonlySet<string>
  organize: SidebarOrganize
  projects: readonly SidebarProject[]
  workspaceStatuses: readonly WorkspaceStatusDefinition[]
  singleProjectScope: boolean
  fields: SidebarRowFields
  compact: boolean
  openRowKey: string | null
  now: number
}>

type RowNodeContext = Readonly<{
  omitProject: boolean
  underWorktree: boolean
  completed: boolean
}>

function rowNodeOf(
  row: SidebarChatRow,
  input: SidebarListPlanInput,
  context: RowNodeContext
): SidebarListNode {
  return {
    kind: 'row',
    row,
    lines: sidebarChatRowLines(row, {
      omitProject: context.omitProject,
      underWorktree: context.underWorktree,
      fields: input.fields,
      compact: input.compact
    }),
    completed: context.completed
  }
}

function sectionNodeOf(
  id: SidebarSectionId,
  rows: readonly SidebarChatRow[],
  input: SidebarListPlanInput,
  omitProject: boolean
): SidebarListNode {
  return {
    kind: 'section',
    id,
    open: input.sectionOpen[id],
    rowCount: rows.length,
    children: rows.map((row) =>
      rowNodeOf(row, input, { omitProject, underWorktree: false, completed: id === 'completed' })
    )
  }
}

function allRowsOf(group: SidebarChatGroup): readonly SidebarChatRow[] {
  return [...group.rows, ...group.children.flatMap(allRowsOf)]
}

function keptRowsOf(
  rows: readonly SidebarChatRow[],
  openRowKey: string | null
): readonly SidebarChatRow[] {
  return rows.filter(
    (row, index) =>
      index < GROUP_ROW_LIMIT || inboxStatusOf(row.state) !== null || row.key === openRowKey
  )
}

function groupNodeOf(
  group: SidebarChatGroup,
  input: SidebarListPlanInput,
  omitProject: boolean,
  underWorktree: boolean
): SidebarListNode {
  const open = !input.collapsedGroups.has(group.id)
  const expanded = input.expandedGroups.has(group.id)
  const kept = keptRowsOf(group.rows, input.openRowKey)
  const hiddenCount = group.rows.length - kept.length
  const shown = expanded ? group.rows : kept
  const childUnderWorktree = underWorktree || group.key.kind === 'worktree'
  const rowNodes = shown.map((row) =>
    rowNodeOf(row, input, {
      omitProject,
      underWorktree: childUnderWorktree,
      completed: false
    })
  )
  const pager: readonly SidebarListNode[] =
    hiddenCount > 0 ? [{ kind: 'pager', groupId: group.id, hiddenCount, expanded }] : []
  return {
    kind: 'group',
    group,
    open,
    rowCount: allRowsOf(group).length,
    collapsedStatus: open ? null : topInboxStatus(allRowsOf(group)),
    children: [
      ...group.children.map((child) => groupNodeOf(child, input, omitProject, childUnderWorktree)),
      ...rowNodes,
      ...pager
    ]
  }
}

export function planSidebarList(input: SidebarListPlanInput): readonly SidebarListNode[] {
  if (input.view === 'activity') {
    return buildActivitySections(input).map((section) =>
      sectionNodeOf(section.id, section.rows, input, input.singleProjectScope)
    )
  }
  const live = input.rows.filter((row) => !isRowCompleted(row, input.done))
  const completed = sortSidebarChatRows(
    input.rows.filter((row) => isRowCompleted(row, input.done)),
    'recent'
  )
  const completedNodes: readonly SidebarListNode[] =
    completed.length > 0
      ? [sectionNodeOf('completed', completed, input, input.singleProjectScope)]
      : []
  const { groupBy } = input.organize
  if (groupBy === 'none') {
    const rows = sortSidebarChatRows(live, input.organize.sort)
    return [
      ...(rows.length > 0 ? [sectionNodeOf('chats', rows, input, input.singleProjectScope)] : []),
      ...completedNodes
    ]
  }
  const omitProject = input.singleProjectScope || groupBy === 'repo'
  const groups = groupSidebarChatRows({
    rows: live,
    groupBy,
    splitByWorktree: input.organize.splitByWorktree,
    projects: input.projects,
    projectOrder: input.organize.projectOrder,
    sort: input.organize.sort,
    workspaceStatuses: input.workspaceStatuses
  })
  return [
    ...groups.map((group) => groupNodeOf(group, input, omitProject, false)),
    ...completedNodes
  ]
}

export type VisibleChat = Readonly<{
  key: string
  address: StructuredThreadAddress
  completed: boolean
}>

function collectVisibleChats(nodes: readonly SidebarListNode[], into: VisibleChat[]): void {
  for (const node of nodes) {
    switch (node.kind) {
      case 'row':
        into.push({ key: node.row.key, address: node.row.address, completed: node.completed })
        break
      case 'section':
      case 'group':
        if (node.open) {
          collectVisibleChats(node.children, into)
        }
        break
      case 'pager':
        break
    }
  }
}

export function visibleChatOrder(nodes: readonly SidebarListNode[]): readonly VisibleChat[] {
  const order: VisibleChat[] = []
  collectVisibleChats(nodes, order)
  return order
}

export function topGroupIdsOf(nodes: readonly SidebarListNode[]): readonly string[] {
  return nodes.flatMap((node) => (node.kind === 'group' ? [node.group.id] : []))
}

export type SidebarRowAncestors = Readonly<{
  sectionIds: readonly SidebarSectionId[]
  groupIds: readonly string[]
}>

export function ancestorsOf(
  nodes: readonly SidebarListNode[],
  rowKey: string
): SidebarRowAncestors | null {
  for (const node of nodes) {
    if (node.kind === 'row' && node.row.key === rowKey) {
      return { sectionIds: [], groupIds: [] }
    }
    if (node.kind === 'group' || node.kind === 'section') {
      const inner = ancestorsOf(node.children, rowKey)
      if (inner) {
        return node.kind === 'group'
          ? { ...inner, groupIds: [node.group.id, ...inner.groupIds] }
          : { ...inner, sectionIds: [node.id, ...inner.sectionIds] }
      }
    }
  }
  return null
}
