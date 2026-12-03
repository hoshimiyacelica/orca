import {
  compareByActivity,
  orderInboxRows,
  pageProjectRows,
  pinnedFirst,
  UNASSIGNED_PROJECT_ID,
  type SidebarChatRow,
  type SidebarProjectGroups,
  type StructuredThreadAddress
} from '@/components/sidebar-chats/sidebar-chat-rows'

const NO_PINNED: ReadonlySet<string> = new Set()

export type SidebarChatDoneRecord = Readonly<Record<string, number>>

export function isRowDone(row: SidebarChatRow, done: SidebarChatDoneRecord): boolean {
  const markedAt = done[row.key]
  return markedAt !== undefined && row.lastActivityAt <= markedAt
}

export function splitDone(
  rows: readonly SidebarChatRow[],
  done: SidebarChatDoneRecord
): Readonly<{ live: readonly SidebarChatRow[]; done: readonly SidebarChatRow[] }> {
  const live: SidebarChatRow[] = []
  const settled: SidebarChatRow[] = []
  for (const row of rows) {
    ;(isRowDone(row, done) ? settled : live).push(row)
  }
  return { live, done: settled.sort(compareByActivity) }
}

export type SidebarActivitySections = Readonly<{
  attention: readonly SidebarChatRow[]
  today: readonly SidebarChatRow[]
  yesterday: readonly SidebarChatRow[]
  earlier: readonly SidebarChatRow[]
}>

function localDayNumber(timestamp: number): number {
  const date = new Date(timestamp)
  return Math.floor(Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()) / 86_400_000)
}

export function activitySections(
  rows: readonly SidebarChatRow[],
  now: number,
  pinned: ReadonlySet<string> = NO_PINNED
): SidebarActivitySections {
  const attention: SidebarChatRow[] = []
  const today: SidebarChatRow[] = []
  const yesterday: SidebarChatRow[] = []
  const earlier: SidebarChatRow[] = []
  const todayNumber = localDayNumber(now)
  for (const row of orderInboxRows(rows)) {
    if (row.state.kind !== 'idle') {
      attention.push(row)
      continue
    }
    const age = todayNumber - localDayNumber(row.lastActivityAt)
    ;(age <= 0 ? today : age === 1 ? yesterday : earlier).push(row)
  }
  return {
    attention: pinnedFirst(attention, pinned),
    today: pinnedFirst(today, pinned),
    yesterday: pinnedFirst(yesterday, pinned),
    earlier: pinnedFirst(earlier, pinned)
  }
}

export type VisibleChat = Readonly<{ key: string; address: StructuredThreadAddress }>

export type VisibleChatOrderInput =
  | Readonly<{
      view: 'projects'
      groups: SidebarProjectGroups
      collapsed: ReadonlySet<string>
      extraPages: Readonly<Record<string, number>>
      openRowKey: string | null
      closedChildren: ReadonlySet<string>
    }>
  | Readonly<{
      view: 'inbox'
      sections: SidebarActivitySections
      earlierOpen: boolean
      done: readonly SidebarChatRow[]
      doneOpen: boolean
      closedChildren: ReadonlySet<string>
    }>

function withVisibleChildren(
  row: SidebarChatRow,
  closedChildren: ReadonlySet<string>,
  into: VisibleChat[]
): void {
  into.push({ key: row.key, address: row.address })
  if (!closedChildren.has(row.key)) {
    for (const child of row.children) {
      into.push({ key: child.key, address: row.address })
    }
  }
}

export function visibleChatOrder(input: VisibleChatOrderInput): readonly VisibleChat[] {
  const order: VisibleChat[] = []
  if (input.view === 'projects') {
    const lists: { id: string; rows: readonly SidebarChatRow[] }[] = [
      ...input.groups.projects,
      { id: UNASSIGNED_PROJECT_ID, rows: input.groups.unassigned }
    ]
    for (const list of lists) {
      if (input.collapsed.has(list.id)) {
        continue
      }
      const page = pageProjectRows(list.rows, input.extraPages[list.id] ?? 0, input.openRowKey)
      for (const row of page.rows) {
        withVisibleChildren(row, input.closedChildren, order)
      }
    }
    return order
  }
  const { attention, today, yesterday, earlier } = input.sections
  const shown = [
    ...attention,
    ...today,
    ...yesterday,
    ...(input.earlierOpen ? earlier : []),
    ...(input.doneOpen ? input.done : [])
  ]
  for (const row of shown) {
    withVisibleChildren(row, input.closedChildren, order)
  }
  return order
}
