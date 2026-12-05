import { translate } from '@/i18n/i18n'
import type { PRState } from '@shared/github/pull-requests/pull-request-types'
import {
  PR_STATE_ORDER,
  PR_STATE_PRESENTATION
} from '@/components/sidebar-chats/sidebar-pull-request-states'
import type {
  WorkspaceSortBy,
  WorkspaceGroupBy
} from '@shared/workspace-view/workspace-view-options'
import type { ProjectOrderBy } from '@shared/ui-chrome/ui-chrome-types'
import type { WorkspaceStatus, WorkspaceStatusDefinition } from '@shared/worktree/types'
import {
  compareByActivity,
  sidebarProjectId,
  type SidebarChatRow,
  type SidebarProject,
  type SidebarProjectKey
} from '@/components/sidebar-chats/sidebar-chat-rows'

export type SidebarChatSort = 'recent' | 'name' | 'manual'

export function sidebarChatSortOf(sortBy: WorkspaceSortBy): SidebarChatSort {
  switch (sortBy) {
    case 'name':
      return 'name'
    case 'manual':
      return 'manual'
    case 'recent':
    case 'smart':
    case 'repo':
      return 'recent'
  }
}

export type SidebarChatGroupKey =
  | Readonly<{ kind: 'project'; project: SidebarProjectKey | null }>
  | Readonly<{ kind: 'worktree'; project: SidebarProjectKey; workspaceId: string }>
  | Readonly<{ kind: 'status'; status: WorkspaceStatus }>
  | Readonly<{ kind: 'pr'; state: PRState | 'none' }>

export type SidebarChatGroup = Readonly<{
  id: string
  key: SidebarChatGroupKey
  label: string
  hostLabel: string | null
  rows: readonly SidebarChatRow[]
  children: readonly SidebarChatGroup[]
}>

export function sidebarChatGroupId(key: SidebarChatGroupKey): string {
  switch (key.kind) {
    case 'project':
      return key.project ? sidebarProjectId(key.project) : JSON.stringify(['project', 'unassigned'])
    case 'worktree':
      return JSON.stringify([
        'worktree',
        key.project.hostId,
        key.project.kind === 'repo' ? key.project.repoId : key.project.folderWorkspaceId,
        key.workspaceId
      ])
    case 'status':
      return JSON.stringify(['status', key.status])
    case 'pr':
      return JSON.stringify(['pr', key.state])
  }
}

const NAME_COLLATOR = new Intl.Collator(undefined, { numeric: true, sensitivity: 'base' })

function compareByKey(a: SidebarChatRow, b: SidebarChatRow): number {
  return a.key < b.key ? -1 : a.key > b.key ? 1 : 0
}

function rowComparatorOf(sort: SidebarChatSort): (a: SidebarChatRow, b: SidebarChatRow) => number {
  switch (sort) {
    case 'recent':
      return compareByActivity
    case 'name':
      return (a, b) => NAME_COLLATOR.compare(a.title, b.title) || compareByKey(a, b)
    case 'manual':
      return (a, b) => a.createdAt - b.createdAt || compareByKey(a, b)
  }
}

function latestActivityOf(rows: readonly SidebarChatRow[]): number {
  return rows.reduce((latest, row) => Math.max(latest, row.lastActivityAt), 0)
}

function bucketBy<K>(
  rows: readonly SidebarChatRow[],
  keyOf: (row: SidebarChatRow) => K,
  idOf: (key: K) => string
): ReadonlyMap<string, Readonly<{ key: K; rows: SidebarChatRow[] }>> {
  const buckets = new Map<string, { key: K; rows: SidebarChatRow[] }>()
  for (const row of rows) {
    const key = keyOf(row)
    const id = idOf(key)
    const bucket = buckets.get(id)
    if (bucket) {
      bucket.rows.push(row)
    } else {
      buckets.set(id, { key, rows: [row] })
    }
  }
  return buckets
}

function worktreeGroupsOf(
  project: SidebarProjectKey,
  rows: readonly SidebarChatRow[]
): readonly SidebarChatGroup[] {
  const buckets = bucketBy(
    rows,
    (row): SidebarChatGroupKey => ({
      kind: 'worktree',
      project,
      workspaceId: row.address.workspaceId
    }),
    sidebarChatGroupId
  )
  return [...buckets.entries()]
    .map(([id, bucket]) => ({
      id,
      key: bucket.key,
      label: bucket.rows[0].place.branch ?? bucket.rows[0].worktreeLabel ?? '',
      hostLabel: null,
      rows: bucket.rows,
      children: []
    }))
    .sort((a, b) => latestActivityOf(b.rows) - latestActivityOf(a.rows))
}

function projectGroupsOf(
  input: Readonly<{
    rows: readonly SidebarChatRow[]
    splitByWorktree: boolean
    projects: readonly SidebarProject[]
    projectOrder: ProjectOrderBy
    comparator: (a: SidebarChatRow, b: SidebarChatRow) => number
  }>
): readonly SidebarChatGroup[] {
  const buckets = bucketBy(
    input.rows,
    (row): SidebarChatGroupKey => ({ kind: 'project', project: row.project }),
    sidebarChatGroupId
  )
  const repoNames = new Map(
    input.projects.map((project) => [sidebarProjectId(project.key), project.repo.displayName])
  )
  const nameCounts = new Map<string, number>()
  for (const bucket of buckets.values()) {
    const name = bucket.rows[0].place.projectName ?? ''
    nameCounts.set(name, (nameCounts.get(name) ?? 0) + 1)
  }
  const groups = [...buckets.entries()].map(([id, bucket]): SidebarChatGroup => {
    const project = bucket.key.kind === 'project' ? bucket.key.project : null
    const rows = bucket.rows.sort(input.comparator)
    const name = (project ? repoNames.get(id) : null) ?? rows[0].place.projectName ?? ''
    const splittable = input.splitByWorktree && project !== null
    const splitRows = splittable ? rows.filter((row) => row.place.folderPath === null) : []
    return {
      id,
      key: bucket.key,
      label: project ? name : translate('overrides.sidebarChats.noProject', 'No project'),
      hostLabel:
        project && (nameCounts.get(name) ?? 0) > 1 ? (rows[0].place.hostName ?? null) : null,
      rows: splittable ? rows.filter((row) => row.place.folderPath !== null) : rows,
      children:
        splittable && project
          ? worktreeGroupsOf(project, splitRows).map((group) => ({
              ...group,
              rows: [...group.rows].sort(input.comparator)
            }))
          : []
    }
  })
  const assigned = groups.filter((group) => group.key.kind === 'project' && group.key.project)
  const unassigned = groups.filter((group) => group.key.kind === 'project' && !group.key.project)
  const manualOrder = new Map(
    input.projects.map((project, index) => [sidebarProjectId(project.key), index])
  )
  const ordered =
    input.projectOrder === 'manual'
      ? assigned.sort(
          (a, b) =>
            (manualOrder.get(a.id) ?? Number.MAX_SAFE_INTEGER) -
              (manualOrder.get(b.id) ?? Number.MAX_SAFE_INTEGER) ||
            latestActivityOf(b.rows) - latestActivityOf(a.rows)
        )
      : assigned.sort(
          (a, b) =>
            latestActivityOf([...b.rows, ...b.children.flatMap((child) => child.rows)]) -
            latestActivityOf([...a.rows, ...a.children.flatMap((child) => child.rows)])
        )
  return [...ordered, ...unassigned]
}

export function groupSidebarChatRows(
  input: Readonly<{
    rows: readonly SidebarChatRow[]
    groupBy: Exclude<WorkspaceGroupBy, 'none'>
    splitByWorktree: boolean
    projects: readonly SidebarProject[]
    projectOrder: ProjectOrderBy
    sort: SidebarChatSort
    workspaceStatuses: readonly WorkspaceStatusDefinition[]
  }>
): readonly SidebarChatGroup[] {
  const comparator = rowComparatorOf(input.sort)
  switch (input.groupBy) {
    case 'repo':
      return projectGroupsOf({ ...input, comparator })
    case 'workspace-status': {
      const fallback = input.workspaceStatuses[0]?.id ?? ''
      const buckets = bucketBy(
        input.rows,
        (row): SidebarChatGroupKey => ({
          kind: 'status',
          status: row.workspaceStatus ?? fallback
        }),
        sidebarChatGroupId
      )
      return input.workspaceStatuses.flatMap((status) => {
        const bucket = buckets.get(sidebarChatGroupId({ kind: 'status', status: status.id }))
        return bucket
          ? [
              {
                id: sidebarChatGroupId(bucket.key),
                key: bucket.key,
                label: status.label,
                hostLabel: null,
                rows: bucket.rows.sort(comparator),
                children: []
              }
            ]
          : []
      })
    }
    case 'pr-status': {
      const buckets = bucketBy(
        input.rows,
        (row): SidebarChatGroupKey => ({ kind: 'pr', state: row.pullRequest?.state ?? 'none' }),
        sidebarChatGroupId
      )
      return PR_STATE_ORDER.flatMap((state) => {
        const bucket = buckets.get(sidebarChatGroupId({ kind: 'pr', state }))
        const presentation = PR_STATE_PRESENTATION[state]
        return bucket
          ? [
              {
                id: sidebarChatGroupId(bucket.key),
                key: bucket.key,
                label: translate(presentation.labelKey, presentation.label),
                hostLabel: null,
                rows: bucket.rows.sort(comparator),
                children: []
              }
            ]
          : []
      })
    }
  }
}

export function sortSidebarChatRows(
  rows: readonly SidebarChatRow[],
  sort: SidebarChatSort
): readonly SidebarChatRow[] {
  return [...rows].sort(rowComparatorOf(sort))
}
