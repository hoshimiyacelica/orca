import type { AppState } from '@/store/types'
import {
  structuredTabPaneKey,
  type StructuredTab
} from '@/components/native-chat/session/status/structured-agent-session-tabs'
import { classifyChildAgents } from '@/components/activity/threads/activity-thread-child-agent'
import { activityThreadStatusId } from '@/components/activity/threads/activity-thread-presentation'
import type { AgentPaneThread } from '@/components/activity/threads/activity-thread-types'
import {
  projectedStructuredChatTabName,
  type StructuredChatTabNames
} from '@/runtime/native-chat/naming/structured-chat-tab-name'
import {
  structuredAgentSessionOwnerForTab,
  structuredAgentSessionTargetForHost
} from '@/runtime/native-chat/session-ownership/structured-agent-session-owner'
import {
  getRepoExecutionHostId,
  getWorktreeExecutionHostId,
  isLocalExecutionHost,
  LOCAL_EXECUTION_HOST_ID,
  type ExecutionHostId
} from '@shared/execution-host/execution-host'
import { getHostDisplayLabelOverrides } from '@shared/execution-host/host-setting-overrides'
import { getHostContextLabel } from '@shared/worktree/row-display/host-context-labels'
import type { FolderWorkspace } from '@shared/folder-workspaces/folder-workspace-types'
import { parseWorkspaceKey } from '@shared/workspace/identity/workspace-scope'
import { getWorkspaceStatus } from '@shared/workspace/status/workspace-statuses'
import { readWorkspaceReviewPR } from '@shared/sidebar-list/feed-facts/workspace-review-facts'
import { getWorktreeHostIdentity } from '@shared/worktree/host-qualified-identity'
import { isFolderRepo } from '@shared/repository/repo-kind'
import type { Repo } from '@shared/repository/repo-types'
import { selectWorkspaceBoardStatuses } from '@/store/workspaces/status/host-workspace-status-columns'
import { getRepoIdFromWorktreeId } from '@shared/worktree/id'
import type { Worktree } from '@shared/worktree/types'
import type { AgentType } from '@shared/agent-status/contracts/agent-status-types'
import { translate } from '@/i18n/i18n'
import { branchName } from '@/lib/source-control/branches/branch-name'
import type { SidebarChatVisibility } from '@/components/sidebar-chats/sidebar-chat-visibility'
import type {
  SidebarChatChildSource,
  SidebarChatRowPlace,
  SidebarChatRowPullRequest,
  SidebarChatRowSource,
  SidebarProject,
  SidebarProjectKey
} from '@/components/sidebar-chats/sidebar-chat-rows'

const UNRESOLVED_HOST_KEY = 'unresolved'

export function projectOf(repo: Repo): SidebarProject {
  return { key: { kind: 'repo', hostId: getRepoExecutionHostId(repo), repoId: repo.id }, repo }
}

export function groupReposById(repos: readonly Repo[]): ReadonlyMap<string, readonly Repo[]> {
  const reposById = new Map<string, Repo[]>()
  for (const repo of repos) {
    reposById.set(repo.id, [...(reposById.get(repo.id) ?? []), repo])
  }
  return reposById
}

export function resolveRepo(
  worktreeId: string,
  owner: string | null,
  threadRepo: Repo | null | undefined,
  reposById: ReadonlyMap<string, readonly Repo[]>
): Repo | null {
  const candidates = threadRepo
    ? [threadRepo]
    : (reposById.get(getRepoIdFromWorktreeId(worktreeId)) ?? [])
  return (
    candidates.find((repo) => getRepoExecutionHostId(repo) === owner) ??
    (candidates.length === 1 ? candidates[0] : null)
  )
}

function knownAgent(agent: AgentType | null | undefined): AgentType | null {
  return agent && agent !== 'unknown' ? agent : null
}

function worktreeOf(
  input: Readonly<{
    tab: StructuredTab
    thread: AgentPaneThread | undefined
    worktreesByRepo: AppState['worktreesByRepo']
    repo: Repo | null
    owner: ExecutionHostId | null
  }>
): Worktree | null {
  const { tab, repo, owner } = input
  return (
    input.thread?.worktree ??
    input.worktreesByRepo[getRepoIdFromWorktreeId(tab.worktreeId)]?.find(
      (worktree) =>
        worktree.id === tab.worktreeId &&
        (owner === null || getWorktreeExecutionHostId(worktree, repo ?? undefined) === owner)
    ) ??
    null
  )
}

function folderWorkspaceOf(
  tab: StructuredTab,
  folderWorkspaces: readonly FolderWorkspace[]
): FolderWorkspace | null {
  const scope = parseWorkspaceKey(tab.worktreeId)
  return scope?.type === 'folder'
    ? (folderWorkspaces.find((folder) => folder.id === scope.folderWorkspaceId) ?? null)
    : null
}

function pullRequestOf(
  worktree: Worktree | null,
  repo: Repo | null,
  prCache: AppState['prCache']
): SidebarChatRowPullRequest | null {
  if (!worktree || !repo || isFolderRepo(repo)) {
    return null
  }
  const pr = readWorkspaceReviewPR(worktree, repo, prCache)
  return pr && typeof pr.number === 'number' && PR_STATES.has(pr.state)
    ? { number: pr.number, state: pr.state }
    : null
}

function placeOf(
  input: Readonly<{
    repo: Repo | null
    worktree: Worktree | null
    folder: FolderWorkspace | null
    owner: ExecutionHostId | null
    hostLabelById: ReadonlyMap<string, string>
  }>
): SidebarChatRowPlace {
  const { repo, worktree, folder, owner } = input
  const folderBacked = folder !== null || (repo !== null && isFolderRepo(repo))
  return {
    projectName: repo?.displayName ?? folder?.name ?? null,
    hostName:
      owner && !isLocalExecutionHost(owner)
        ? getHostContextLabel(owner, { hostLabelById: input.hostLabelById })
        : null,
    branch: !folderBacked && worktree?.branch ? branchName(worktree.branch) : null,
    folderPath: folder?.folderPath ?? (folderBacked ? (worktree?.path ?? null) : null)
  }
}

const PR_STATES: ReadonlySet<string> = new Set(['open', 'closed', 'merged', 'draft'])

function isVisible(
  visibility: SidebarChatVisibility,
  worktree: Worktree | null,
  folder: FolderWorkspace | null
): boolean {
  if (folder) {
    return !visibility.hiddenFolderWorkspaceIds.has(folder.id)
  }
  return worktree === null || visibility.worktreeIdentities.has(getWorktreeHostIdentity(worktree))
}

function workspaceStatusOf(
  worktree: Worktree | null,
  folder: FolderWorkspace | null,
  statuses: Parameters<typeof getWorkspaceStatus>[1]
): string | null {
  const workspace = folder ?? worktree
  return workspace ? getWorkspaceStatus(workspace, statuses) : null
}

function projectKeyOf(
  repo: Repo | null,
  folder: FolderWorkspace | null,
  hostId: ExecutionHostId
): SidebarProjectKey | null {
  if (repo) {
    return projectOf(repo).key
  }
  return folder ? { kind: 'folder', hostId, folderWorkspaceId: folder.id } : null
}

function worktreeLabelOf(worktree: Worktree | null, repo: Repo | null): string | null {
  if (!worktree) {
    return null
  }
  return worktree.isMainWorktree && repo
    ? translate('overrides.sidebarChats.mainWorktree', '{{project}} (main)', {
        project: repo.displayName
      })
    : worktree.displayName
}

function childSourcesOf(
  children: readonly AgentPaneThread[],
  tabsByPaneKey: ReadonlyMap<string, StructuredTab>,
  names: StructuredChatTabNames
): readonly SidebarChatChildSource[] {
  return children.map((child) => {
    const tab = tabsByPaneKey.get(child.paneKey)
    return {
      key: child.paneKey,
      title: tab ? projectedStructuredChatTabName(tab, names) : child.paneTitle,
      status: activityThreadStatusId(child),
      unread: child.unread,
      agent: knownAgent(child.agentType)
    }
  })
}

export type SidebarChatSourceEntry = Readonly<{ source: SidebarChatRowSource; visible: boolean }>

export function toRowSources(input: {
  tabs: readonly StructuredTab[]
  threads: readonly AgentPaneThread[]
  names: StructuredChatTabNames
  repos: readonly Repo[]
  worktreesByRepo: AppState['worktreesByRepo']
  visibility: SidebarChatVisibility
  state: AppState
}): SidebarChatSourceEntry[] {
  const hostLabelById = getHostDisplayLabelOverrides(input.state.settings)
  const workspaceStatuses = selectWorkspaceBoardStatuses(input.state)
  const threadsByPaneKey = new Map(input.threads.map((thread) => [thread.paneKey, thread]))
  const childPaneKeys = classifyChildAgents(input.threads).parentPaneKeyByChild
  const childrenByParent = new Map<string, AgentPaneThread[]>()
  for (const thread of input.threads) {
    const parentPaneKey = childPaneKeys.get(thread.paneKey)
    if (parentPaneKey) {
      childrenByParent.set(parentPaneKey, [...(childrenByParent.get(parentPaneKey) ?? []), thread])
    }
  }
  const tabsByPaneKey = new Map(input.tabs.map((tab) => [structuredTabPaneKey(tab), tab]))
  const reposById = groupReposById(input.repos)
  const sources: SidebarChatSourceEntry[] = []
  for (const tab of input.tabs) {
    const paneKey = structuredTabPaneKey(tab)
    if (childPaneKeys.has(paneKey)) {
      continue
    }
    const thread = threadsByPaneKey.get(paneKey)
    const owner = input.names.get(tab)?.owner ?? structuredAgentSessionOwnerForTab(input.state, tab)
    const repo = resolveRepo(tab.worktreeId, owner, thread?.repo, reposById)
    const worktree = worktreeOf({
      tab,
      thread,
      worktreesByRepo: input.worktreesByRepo,
      repo,
      owner
    })
    const folder = folderWorkspaceOf(tab, input.state.folderWorkspaces)
    if (repo?.hiddenAt !== undefined) {
      continue
    }
    const hostId = owner ?? LOCAL_EXECUTION_HOST_ID
    sources.push({
      visible: isVisible(input.visibility, worktree, folder),
      source: {
        address: {
          target: structuredAgentSessionTargetForHost(owner),
          workspaceId: tab.worktreeId,
          sessionId: tab.entityId,
          tabId: tab.id
        },
        hostKey: owner ?? UNRESOLVED_HOST_KEY,
        title: projectedStructuredChatTabName(tab, input.names),
        status: thread ? activityThreadStatusId(thread) : null,
        unread: thread?.unread ?? false,
        lifecycle: null,
        lastActivityAt: thread?.latestTimestamp ?? tab.createdAt,
        createdAt: tab.createdAt,
        project: projectKeyOf(repo, folder, hostId),
        workspaceStatus: workspaceStatusOf(worktree, folder, workspaceStatuses),
        agent: knownAgent(thread?.agentType ?? tab.agentSessionAgent),
        place: placeOf({ repo, worktree, folder, owner, hostLabelById }),
        pullRequest: pullRequestOf(worktree, repo, input.state.prCache),
        worktreeLabel: worktreeLabelOf(worktree, repo),
        reply: thread?.responsePreview ? thread.responsePreview : null,
        children: childSourcesOf(childrenByParent.get(paneKey) ?? [], tabsByPaneKey, input.names)
      }
    })
  }
  return sources
}
