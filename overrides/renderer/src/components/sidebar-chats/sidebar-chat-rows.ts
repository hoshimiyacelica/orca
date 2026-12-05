import type { ExecutionHostId } from '@shared/execution-host/execution-host'
import type { RuntimeClientTarget } from '@shared/remote-runtime/host-catalog/runtime-client-target'
import type { Repo } from '@shared/repository/repo-types'
import type { AgentListStatus } from '@shared/agent-status/presentation/agent-list-status'
import type { AgentType } from '@shared/agent-status/contracts/agent-status-types'
import type { WorkspaceStatus } from '@shared/worktree/types'
import type { PRState } from '@shared/github/pull-requests/pull-request-types'

export type StructuredThreadAddress = Readonly<{
  target: RuntimeClientTarget | null
  workspaceId: string
  sessionId: string
  tabId: string
}>

export type InboxStatus = 'approval' | 'question' | 'failed' | 'unread' | 'running'

export const INBOX_STATUS_ORDER = [
  'approval',
  'question',
  'failed',
  'unread',
  'running'
] as const satisfies readonly InboxStatus[]

export type ThreadInboxState =
  | Readonly<{ kind: 'attention'; reason: 'approval' | 'question' }>
  | Readonly<{ kind: 'failed' }>
  | Readonly<{ kind: 'unread' }>
  | Readonly<{ kind: 'running' }>
  | Readonly<{ kind: 'idle' }>

export type SidebarRepoProjectKey = Readonly<{
  kind: 'repo'
  hostId: ExecutionHostId
  repoId: Repo['id']
}>

export type SidebarProjectKey =
  | SidebarRepoProjectKey
  | Readonly<{ kind: 'folder'; hostId: ExecutionHostId; folderWorkspaceId: string }>

export type SidebarChatRowPlace = Readonly<{
  projectName: string | null
  hostName: string | null
  branch: string | null
  folderPath: string | null
}>

export type SidebarChatRowPullRequest = Readonly<{ number: number; state: PRState }>

export type SidebarChatChild = Readonly<{
  key: string
  title: string
  state: ThreadInboxState
  agent: AgentType | null
}>

export type SidebarChatRow = Readonly<{
  key: string
  address: StructuredThreadAddress
  title: string
  state: ThreadInboxState
  lastActivityAt: number
  createdAt: number
  project: SidebarProjectKey | null
  workspaceStatus: WorkspaceStatus | null
  agent: AgentType | null
  runningSubagentCount: number
  place: SidebarChatRowPlace
  pullRequest: SidebarChatRowPullRequest | null
  worktreeLabel: string | null
  reply: string | null
  children: readonly SidebarChatChild[]
}>

export type SidebarRowFields = Readonly<{
  branch: boolean
  pr: boolean
  agent: boolean
  location: boolean
}>

export type SidebarProject = Readonly<{
  key: SidebarRepoProjectKey
  repo: Repo
}>

export type SessionLifecycle = 'starting' | 'launch-failed' | null

export type SidebarChatChildSource = Readonly<{
  key: string
  title: string
  status: AgentListStatus | null
  unread: boolean
  agent: AgentType | null
}>

export type SidebarChatRowSource = Readonly<{
  address: StructuredThreadAddress
  hostKey: string
  title: string
  status: AgentListStatus | null
  unread: boolean
  lifecycle: SessionLifecycle
  lastActivityAt: number
  createdAt: number
  project: SidebarProjectKey | null
  workspaceStatus: WorkspaceStatus | null
  agent: AgentType | null
  place: SidebarChatRowPlace
  pullRequest: SidebarChatRowPullRequest | null
  worktreeLabel: string | null
  reply: string | null
  children: readonly SidebarChatChildSource[]
}>

export function sidebarProjectId(key: SidebarProjectKey): string {
  return key.kind === 'repo'
    ? JSON.stringify([key.hostId, key.repoId])
    : JSON.stringify(['folder', key.hostId, key.folderWorkspaceId])
}

export function sidebarChatRowKey(hostKey: string, address: StructuredThreadAddress): string {
  return JSON.stringify([hostKey, address.workspaceId, address.sessionId])
}

function liveStatusOf(
  status: AgentListStatus | null,
  lifecycle: SessionLifecycle
): InboxStatus | null {
  const candidates = new Set<InboxStatus>()
  switch (status) {
    case 'blocked':
    case 'permission':
      candidates.add('approval')
      break
    case 'waiting':
      candidates.add('question')
      break
    case 'failed':
      candidates.add('failed')
      break
    case 'working':
    case 'monitoring':
      candidates.add('running')
      break
    case 'done':
    case 'idle':
    case 'interrupted':
    case 'unconfirmed':
    case 'unverifiable':
    case null:
      break
  }
  if (lifecycle === 'launch-failed') {
    candidates.add('failed')
  }
  if (lifecycle === 'starting') {
    candidates.add('running')
  }
  return INBOX_STATUS_ORDER.find((candidate) => candidates.has(candidate)) ?? null
}

export function threadInboxState(
  input: Readonly<{ status: AgentListStatus | null; unread: boolean; lifecycle: SessionLifecycle }>
): ThreadInboxState {
  switch (liveStatusOf(input.status, input.lifecycle)) {
    case 'approval':
      return { kind: 'attention', reason: 'approval' }
    case 'question':
      return { kind: 'attention', reason: 'question' }
    case 'failed':
      return { kind: 'failed' }
    case 'running':
      return { kind: 'running' }
    case 'unread':
    case null:
      return input.unread ? { kind: 'unread' } : { kind: 'idle' }
  }
}

export function inboxStatusOf(state: ThreadInboxState): InboxStatus | null {
  switch (state.kind) {
    case 'attention':
      return state.reason
    case 'failed':
    case 'unread':
    case 'running':
      return state.kind
    case 'idle':
      return null
  }
}

export function compareInboxStatus(a: InboxStatus, b: InboxStatus): number {
  return INBOX_STATUS_ORDER.indexOf(a) - INBOX_STATUS_ORDER.indexOf(b)
}

export function topInboxStatus(rows: readonly Pick<SidebarChatRow, 'state'>[]): InboxStatus | null {
  let top: InboxStatus | null = null
  for (const row of rows) {
    const status = inboxStatusOf(row.state)
    if (status && (top === null || compareInboxStatus(status, top) < 0)) {
      top = status
    }
  }
  return top
}

function rowStateOf(
  source: SidebarChatRowSource,
  children: readonly SidebarChatChild[],
  open: boolean
): ThreadInboxState {
  const state = threadInboxState({
    status: source.status,
    unread: source.unread,
    lifecycle: source.lifecycle
  })
  if (state.kind === 'unread' && open) {
    return { kind: 'idle' }
  }
  if (state.kind === 'idle' && children.some((child) => child.state.kind === 'running')) {
    return { kind: 'running' }
  }
  return state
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
    const children = source.children.map((child): SidebarChatChild => ({
      key: child.key,
      title: child.title,
      state: threadInboxState({ status: child.status, unread: child.unread, lifecycle: null }),
      agent: child.agent
    }))
    rows.push({
      key,
      address: source.address,
      title: source.title,
      state: rowStateOf(source, children, key === openRowKey),
      lastActivityAt: source.lastActivityAt,
      createdAt: source.createdAt,
      project: source.project,
      workspaceStatus: source.workspaceStatus,
      agent: source.agent,
      runningSubagentCount: children.filter((child) => child.state.kind === 'running').length,
      place: source.place,
      pullRequest: source.pullRequest,
      worktreeLabel: source.worktreeLabel,
      reply: source.reply,
      children
    })
  }
  return rows
}

export function compareByActivity(a: SidebarChatRow, b: SidebarChatRow): number {
  if (a.lastActivityAt !== b.lastActivityAt) {
    return b.lastActivityAt - a.lastActivityAt
  }
  return a.key < b.key ? -1 : a.key > b.key ? 1 : 0
}

export type SidebarChatRowLines = Readonly<{
  agent: boolean
  second:
    | Readonly<{
        lead: 'place'
        place: string
        trail: Readonly<{ branch: string | null; folderPath: string | null }>
        pullRequest: SidebarChatRowPullRequest | null
      }>
    | Readonly<{ lead: 'branch'; text: string; pullRequest: SidebarChatRowPullRequest | null }>
    | Readonly<{ lead: 'folder'; text: string; pullRequest: SidebarChatRowPullRequest | null }>
    | Readonly<{ lead: 'none'; pullRequest: SidebarChatRowPullRequest }>
    | null
}>

const PLACE_SEPARATOR = ' · '

export function sidebarChatRowLines(
  row: SidebarChatRow,
  context: Readonly<{
    omitProject: boolean
    underWorktree: boolean
    fields: SidebarRowFields
    compact: boolean
  }>
): SidebarChatRowLines {
  const { fields, underWorktree } = context
  const agent = fields.agent
  if (context.compact) {
    return { agent, second: null }
  }
  const showTrail = fields.branch && !underWorktree
  const branch = showTrail ? row.place.branch : null
  const folderPath = showTrail ? row.place.folderPath : null
  const pullRequest = fields.pr && !underWorktree ? row.pullRequest : null
  const place = fields.location
    ? [context.omitProject ? null : row.place.projectName, row.place.hostName]
        .filter((part): part is string => part !== null)
        .join(PLACE_SEPARATOR)
    : ''
  if (place) {
    return { agent, second: { lead: 'place', place, trail: { branch, folderPath }, pullRequest } }
  }
  if (branch) {
    return { agent, second: { lead: 'branch', text: branch, pullRequest } }
  }
  if (folderPath) {
    return { agent, second: { lead: 'folder', text: folderPath, pullRequest } }
  }
  return { agent, second: pullRequest ? { lead: 'none', pullRequest } : null }
}
