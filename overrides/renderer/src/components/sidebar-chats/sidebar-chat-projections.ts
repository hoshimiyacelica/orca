import {
  compareByActivity,
  compareInboxStatus,
  inboxStatusOf,
  type SidebarChatRow
} from '@/components/sidebar-chats/sidebar-chat-rows'

export type ActivityPeriod = 'today' | 'yesterday' | 'last7Days' | 'last30Days'

export const ACTIVITY_PERIODS = [
  { id: 'today', maxAgeDays: 0 },
  { id: 'yesterday', maxAgeDays: 1 },
  { id: 'last7Days', maxAgeDays: 6 },
  { id: 'last30Days', maxAgeDays: 29 }
] as const satisfies readonly Readonly<{ id: ActivityPeriod; maxAgeDays: number }>[]

export type SidebarSectionId = 'priority' | ActivityPeriod | 'older' | 'chats' | 'completed'

export const SIDEBAR_SECTIONS: Readonly<
  Record<SidebarSectionId, Readonly<{ labelKey: string; label: string; defaultOpen: boolean }>>
> = {
  priority: {
    labelKey: 'overrides.sidebarChats.sectionPriority',
    label: 'Priority',
    defaultOpen: true
  },
  today: { labelKey: 'overrides.sidebarChats.sectionToday', label: 'Today', defaultOpen: true },
  yesterday: {
    labelKey: 'overrides.sidebarChats.sectionYesterday',
    label: 'Yesterday',
    defaultOpen: true
  },
  last7Days: {
    labelKey: 'overrides.sidebarChats.sectionLast7Days',
    label: 'Last 7 days',
    defaultOpen: true
  },
  last30Days: {
    labelKey: 'overrides.sidebarChats.sectionLast30Days',
    label: 'Last 30 days',
    defaultOpen: false
  },
  older: {
    labelKey: 'overrides.sidebarChats.sectionEarlier',
    label: 'Earlier',
    defaultOpen: false
  },
  chats: { labelKey: 'overrides.sidebarChats.sectionChats', label: 'Chats', defaultOpen: true },
  completed: {
    labelKey: 'overrides.sidebarChats.sectionCompleted',
    label: 'Done',
    defaultOpen: false
  }
}

export const SIDEBAR_SECTION_ORDER = [
  'priority',
  'today',
  'yesterday',
  'last7Days',
  'last30Days',
  'older',
  'chats',
  'completed'
] as const satisfies readonly SidebarSectionId[]

export function sectionRecord<T>(
  valueOf: (id: SidebarSectionId) => T
): Readonly<Record<SidebarSectionId, T>> {
  return {
    priority: valueOf('priority'),
    today: valueOf('today'),
    yesterday: valueOf('yesterday'),
    last7Days: valueOf('last7Days'),
    last30Days: valueOf('last30Days'),
    older: valueOf('older'),
    chats: valueOf('chats'),
    completed: valueOf('completed')
  }
}

export type SidebarSection = Readonly<{ id: SidebarSectionId; rows: readonly SidebarChatRow[] }>

export type SidebarChatDoneRecord = Readonly<Record<string, number>>

export function isRowCompleted(row: SidebarChatRow, done: SidebarChatDoneRecord): boolean {
  const markedAt = done[row.key]
  if (markedAt === undefined || row.lastActivityAt > markedAt) {
    return false
  }
  return row.state.kind !== 'attention' && row.state.kind !== 'running'
}

function localDayNumber(timestamp: number): number {
  const date = new Date(timestamp)
  return Math.floor(Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()) / 86_400_000)
}

export function activitySectionOf(
  row: SidebarChatRow,
  input: Readonly<{
    done: SidebarChatDoneRecord
    shownPeriods: ReadonlySet<ActivityPeriod>
    now: number
  }>
): SidebarSectionId {
  if (isRowCompleted(row, input.done)) {
    return 'completed'
  }
  if (inboxStatusOf(row.state) !== null) {
    return 'priority'
  }
  const age = localDayNumber(input.now) - localDayNumber(row.lastActivityAt)
  const period = ACTIVITY_PERIODS.find(
    (candidate) => input.shownPeriods.has(candidate.id) && candidate.maxAgeDays >= age
  )
  return period?.id ?? 'older'
}

function comparePriority(a: SidebarChatRow, b: SidebarChatRow): number {
  const left = inboxStatusOf(a.state)
  const right = inboxStatusOf(b.state)
  const byStatus = left && right ? compareInboxStatus(left, right) : 0
  return byStatus || compareByActivity(a, b)
}

export function buildActivitySections(
  input: Readonly<{
    rows: readonly SidebarChatRow[]
    done: SidebarChatDoneRecord
    shownPeriods: ReadonlySet<ActivityPeriod>
    now: number
  }>
): readonly SidebarSection[] {
  const bySection = new Map<SidebarSectionId, SidebarChatRow[]>()
  for (const row of input.rows) {
    const id = activitySectionOf(row, input)
    bySection.set(id, [...(bySection.get(id) ?? []), row])
  }
  return SIDEBAR_SECTION_ORDER.flatMap((id) => {
    const rows = bySection.get(id)
    return rows
      ? [{ id, rows: [...rows].sort(id === 'priority' ? comparePriority : compareByActivity) }]
      : []
  })
}
