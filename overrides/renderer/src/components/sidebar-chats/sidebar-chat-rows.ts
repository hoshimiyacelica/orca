import type { ExecutionHostId } from '@shared/execution-host/execution-host'
import type { RuntimeClientTarget } from '@shared/remote-runtime/host-catalog/runtime-client-target'
import type { Repo } from '@shared/repository/repo-types'
import type { AgentListStatus } from '@shared/agent-status/presentation/agent-list-status'

export type SidebarChatView = 'inbox' | 'projects'

export const SIDEBAR_PROJECT_THREAD_PAGE_SIZE = 5

export type StructuredThreadAddress = Readonly<{
  target: RuntimeClientTarget | null
  workspaceId: string
  sessionId: string
  tabId: string
}>

export type ThreadInboxState =
  | Readonly<{ kind: 'attention'; reason: 'approval' | 'question' }>
  | Readonly<{ kind: 'unread' }>
  | Readonly<{ kind: 'running' }>
  | Readonly<{ kind: 'idle' }>

export type SidebarProjectKey = Readonly<{
  hostId: ExecutionHostId
  repoId: Repo['id']
}>

export type SidebarChatRow = Readonly<{
  key: string
  address: StructuredThreadAddress
  title: string
  state: ThreadInboxState
  lastActivityAt: number
  project: SidebarProjectKey | null
}>

export type SidebarProject = Readonly<{
  key: SidebarProjectKey
  repo: Repo
}>

export type SidebarCollapsedProjectState = Extract<
  ThreadInboxState,
  { kind: 'attention' } | { kind: 'running' }
>

export type SidebarProjectGroup = Readonly<{
  key: SidebarProjectKey
  id: string
  repo: Repo
  rows: readonly SidebarChatRow[]
  collapsedState: SidebarCollapsedProjectState | null
}>

export type SidebarProjectGroups = Readonly<{
  projects: readonly SidebarProjectGroup[]
  unassigned: readonly SidebarChatRow[]
}>

export type SidebarChatRowSource = Readonly<{
  address: StructuredThreadAddress
  hostKey: string
  title: string
  status: AgentListStatus | null
  unread: boolean
  lastActivityAt: number
  project: SidebarProjectKey | null
}>

export const UNASSIGNED_PROJECT_ID = 'unassigned'

export function sidebarProjectId(key: SidebarProjectKey): string {
  return JSON.stringify([key.hostId, key.repoId])
}

export function sidebarRowProjectId(row: SidebarChatRow): string {
  return row.project ? sidebarProjectId(row.project) : UNASSIGNED_PROJECT_ID
}

export function sidebarChatRowKey(hostKey: string, address: StructuredThreadAddress): string {
  return JSON.stringify([hostKey, address.workspaceId, address.sessionId])
}

function inboxStateOf(source: SidebarChatRowSource): ThreadInboxState {
  switch (source.status) {
    case 'blocked':
    case 'permission':
      return { kind: 'attention', reason: 'approval' }
    case 'waiting':
      return { kind: 'attention', reason: 'question' }
    case 'working':
    case 'monitoring':
      return { kind: 'running' }
    case 'done':
    case 'failed':
    case 'idle':
    case 'interrupted':
    case 'unconfirmed':
    case 'unverifiable':
    case null:
      return source.unread ? { kind: 'unread' } : { kind: 'idle' }
  }
}

export function buildSidebarChatRows(
  sources: readonly SidebarChatRowSource[],
  openRowKey: string | null
): readonly SidebarChatRow[] {
  const rows: SidebarChatRow[] = []
  const seen = new Set<string>()
  for (const source of sources) {
    const key = sidebarChatRowKey(source.hostKey, source.address)
    if (seen.has(key)) {
      continue
    }
    seen.add(key)
    const state = inboxStateOf(source)
    rows.push({
      key,
      address: source.address,
      title: source.title,
      state: state.kind === 'unread' && key === openRowKey ? { kind: 'idle' } : state,
      lastActivityAt: source.lastActivityAt,
      project: source.project
    })
  }
  return rows
}

const INBOX_RANK: Record<ThreadInboxState['kind'], number> = {
  attention: 0,
  unread: 1,
  running: 2,
  idle: 3
}

function compareByActivity(a: SidebarChatRow, b: SidebarChatRow): number {
  if (a.lastActivityAt !== b.lastActivityAt) {
    return b.lastActivityAt - a.lastActivityAt
  }
  return a.key < b.key ? -1 : a.key > b.key ? 1 : 0
}

export function orderInboxRows(rows: readonly SidebarChatRow[]): readonly SidebarChatRow[] {
  return [...rows].sort(
    (a, b) => INBOX_RANK[a.state.kind] - INBOX_RANK[b.state.kind] || compareByActivity(a, b)
  )
}

function collapsedStateOf(rows: readonly SidebarChatRow[]): SidebarCollapsedProjectState | null {
  let running: SidebarCollapsedProjectState | null = null
  for (const row of rows) {
    if (row.state.kind === 'attention') {
      return row.state
    }
    if (row.state.kind === 'running') {
      running = row.state
    }
  }
  return running
}

export function groupRowsByProject(input: {
  rows: readonly SidebarChatRow[]
  projects: readonly SidebarProject[]
}): SidebarProjectGroups {
  const rowsByProject = new Map<string, SidebarChatRow[]>()
  for (const project of input.projects) {
    rowsByProject.set(sidebarProjectId(project.key), [])
  }
  const unassigned: SidebarChatRow[] = []
  for (const row of input.rows) {
    const bucket = row.project ? rowsByProject.get(sidebarProjectId(row.project)) : undefined
    if (bucket) {
      bucket.push(row)
    } else {
      unassigned.push(row)
    }
  }
  const projects: SidebarProjectGroup[] = []
  for (const project of input.projects) {
    const id = sidebarProjectId(project.key)
    const bucket = rowsByProject.get(id)
    if (!bucket) {
      continue
    }
    rowsByProject.delete(id)
    const rows = bucket.sort(compareByActivity)
    projects.push({
      key: project.key,
      id,
      repo: project.repo,
      rows,
      collapsedState: collapsedStateOf(rows)
    })
  }
  return { projects, unassigned: unassigned.sort(compareByActivity) }
}

export type SidebarProjectPage = Readonly<{
  rows: readonly SidebarChatRow[]
  canShowMore: boolean
  canShowLess: boolean
}>

export function pageProjectRows(
  rows: readonly SidebarChatRow[],
  extraPages: number,
  openRowKey: string | null
): SidebarProjectPage {
  const limit = SIDEBAR_PROJECT_THREAD_PAGE_SIZE * (1 + extraPages)
  const visible = rows.slice(0, limit)
  const openRow = rows.findIndex((row) => row.key === openRowKey)
  if (openRow >= limit) {
    visible.push(rows[openRow])
  }
  return {
    rows: visible,
    canShowMore: rows.length > limit,
    canShowLess: extraPages > 0
  }
}
