import React from 'react'
import { useAppStore } from '@/store'
import type { AppState } from '@/store/types'
import { selectActiveTabForWorktree } from '@/store/slices/tabs/active-tab-selection'
import {
  getStructuredAgentSessionTabs,
  structuredTabPaneKey,
  type StructuredTab
} from '@/components/native-chat/session/status/structured-agent-session-tabs'
import { useAllAgentPaneThreads } from '@/components/activity/threads/use-agent-pane-threads'
import { classifyChildAgents } from '@/components/activity/threads/activity-thread-child-agent'
import { activityThreadStatusId } from '@/components/activity/threads/activity-thread-presentation'
import type { AgentPaneThread } from '@/components/activity/threads/activity-thread-types'
import { useStructuredChatTabNames } from '@/runtime/native-chat/naming/structured-chat-name-observation'
import {
  projectedStructuredChatTabName,
  type StructuredChatTabNames
} from '@/runtime/native-chat/naming/structured-chat-tab-name'
import {
  structuredAgentSessionOwnerForTab,
  structuredAgentSessionTargetForHost
} from '@/runtime/native-chat/session-ownership/structured-agent-session-owner'
import { getRepoExecutionHostId } from '@shared/execution-host/execution-host'
import type { Repo } from '@shared/repository/repo-types'
import { getRepoIdFromWorktreeId } from '@shared/worktree/id'
import type { Worktree } from '@shared/worktree/types'
import type { AgentType } from '@shared/agent-status/contracts/agent-status-types'
import { translate } from '@/i18n/i18n'
import { branchName } from '@/lib/source-control/branches/branch-name'
import {
  buildSidebarChatRows,
  sidebarChatRowKey,
  sidebarProjectId,
  type SidebarChatChildSource,
  type SidebarChatRow,
  type SidebarChatRowSource,
  type SidebarProject
} from '@/components/sidebar-chats/sidebar-chat-rows'

const UNRESOLVED_HOST_KEY = 'unresolved'

function projectOf(repo: Repo): SidebarProject {
  return { key: { hostId: getRepoExecutionHostId(repo), repoId: repo.id }, repo }
}

export function useSidebarProjects(): readonly SidebarProject[] {
  const repos = useAppStore((s) => s.repos)
  return React.useMemo(() => {
    const seen = new Set<string>()
    const projects: SidebarProject[] = []
    for (const repo of repos) {
      const project = projectOf(repo)
      const id = sidebarProjectId(project.key)
      if (repo.hiddenAt === undefined && !seen.has(id)) {
        seen.add(id)
        projects.push(project)
      }
    }
    return projects
  }, [repos])
}

function selectOpenChat(state: AppState): string | null {
  const worktreeId = state.activeWorktreeId
  if (!worktreeId || state.activeTabType !== 'agent-session') {
    return null
  }
  const tab = selectActiveTabForWorktree(state, worktreeId)
  return tab?.contentType === 'agent-session' ? JSON.stringify([worktreeId, tab.id]) : null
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
  tab: StructuredTab,
  thread: AgentPaneThread | undefined,
  worktreesByRepo: AppState['worktreesByRepo']
): Worktree | null {
  return (
    thread?.worktree ??
    worktreesByRepo[getRepoIdFromWorktreeId(tab.worktreeId)]?.find(
      (worktree) => worktree.id === tab.worktreeId
    ) ??
    null
  )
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

function toRowSources(input: {
  tabs: readonly StructuredTab[]
  threads: readonly AgentPaneThread[]
  names: StructuredChatTabNames
  repos: readonly Repo[]
  worktreesByRepo: AppState['worktreesByRepo']
  state: AppState
}): SidebarChatRowSource[] {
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
  const sources: SidebarChatRowSource[] = []
  for (const tab of input.tabs) {
    const paneKey = structuredTabPaneKey(tab)
    if (childPaneKeys.has(paneKey)) {
      continue
    }
    const thread = threadsByPaneKey.get(paneKey)
    const owner = input.names.get(tab)?.owner ?? structuredAgentSessionOwnerForTab(input.state, tab)
    const repo = resolveRepo(tab.worktreeId, owner, thread?.repo, reposById)
    const worktree = worktreeOf(tab, thread, input.worktreesByRepo)
    if (repo?.hiddenAt !== undefined) {
      continue
    }
    sources.push({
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
      lastActivityAt: thread?.latestTimestamp ?? tab.createdAt,
      project: repo ? projectOf(repo).key : null,
      agent: knownAgent(thread?.agentType ?? tab.agentSessionAgent),
      branch: worktree?.branch ? branchName(worktree.branch) : null,
      worktreeLabel: worktreeLabelOf(worktree, repo),
      reply: thread?.responsePreview ? thread.responsePreview : null,
      children: childSourcesOf(childrenByParent.get(paneKey) ?? [], tabsByPaneKey, input.names)
    })
  }
  return sources
}

export type SidebarChatListModel = Readonly<{
  rows: readonly SidebarChatRow[]
  openRowKey: string | null
}>

export function useSidebarChatRows(): SidebarChatListModel {
  const tabs = useAppStore((s) => getStructuredAgentSessionTabs(s.unifiedTabsByWorktree))
  const repos = useAppStore((s) => s.repos)
  const worktreesByRepo = useAppStore((s) => s.worktreesByRepo)
  const openChat = useAppStore(selectOpenChat)
  const names = useStructuredChatTabNames()
  const { allThreads } = useAllAgentPaneThreads({ inbox: true })
  const sources = React.useMemo(
    () =>
      toRowSources({
        tabs,
        threads: allThreads,
        names,
        repos,
        worktreesByRepo,
        state: useAppStore.getState()
      }),
    [tabs, allThreads, names, repos, worktreesByRepo]
  )
  const openSource = openChat
    ? sources.find(
        (source) => JSON.stringify([source.address.workspaceId, source.address.tabId]) === openChat
      )
    : undefined
  const openRowKey = openSource ? sidebarChatRowKey(openSource.hostKey, openSource.address) : null
  const rows = React.useMemo(() => buildSidebarChatRows(sources, openRowKey), [sources, openRowKey])
  return { rows, openRowKey }
}
