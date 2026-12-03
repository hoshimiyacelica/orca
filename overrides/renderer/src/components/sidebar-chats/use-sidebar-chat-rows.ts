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
import {
  buildSidebarChatRows,
  sidebarChatRowKey,
  sidebarProjectId,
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

function resolveRepo(
  tab: StructuredTab,
  owner: string | null,
  threadRepo: Repo | null | undefined,
  reposById: ReadonlyMap<string, readonly Repo[]>
): Repo | null {
  const candidates = threadRepo
    ? [threadRepo]
    : (reposById.get(getRepoIdFromWorktreeId(tab.worktreeId)) ?? [])
  return (
    candidates.find((repo) => getRepoExecutionHostId(repo) === owner) ??
    (candidates.length === 1 ? candidates[0] : null)
  )
}

function toRowSources(input: {
  tabs: readonly StructuredTab[]
  threads: readonly AgentPaneThread[]
  names: StructuredChatTabNames
  repos: readonly Repo[]
  state: AppState
}): SidebarChatRowSource[] {
  const threadsByPaneKey = new Map(input.threads.map((thread) => [thread.paneKey, thread]))
  const childPaneKeys = classifyChildAgents(input.threads).parentPaneKeyByChild
  const reposById = new Map<string, Repo[]>()
  for (const repo of input.repos) {
    reposById.set(repo.id, [...(reposById.get(repo.id) ?? []), repo])
  }
  const sources: SidebarChatRowSource[] = []
  for (const tab of input.tabs) {
    const paneKey = structuredTabPaneKey(tab)
    if (childPaneKeys.has(paneKey)) {
      continue
    }
    const thread = threadsByPaneKey.get(paneKey)
    const owner = input.names.get(tab)?.owner ?? structuredAgentSessionOwnerForTab(input.state, tab)
    const repo = resolveRepo(tab, owner, thread?.repo, reposById)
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
      project: repo ? projectOf(repo).key : null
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
  const openChat = useAppStore(selectOpenChat)
  const names = useStructuredChatTabNames()
  const { allThreads } = useAllAgentPaneThreads()
  const sources = React.useMemo(
    () => toRowSources({ tabs, threads: allThreads, names, repos, state: useAppStore.getState() }),
    [tabs, allThreads, names, repos]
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
