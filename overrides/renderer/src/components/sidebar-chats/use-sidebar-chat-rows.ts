import React from 'react'
import { useAppStore } from '@/store'
import type { AppState } from '@/store/types'
import { selectActiveTabForWorktree } from '@/store/slices/tabs/active-tab-selection'
import { getStructuredAgentSessionTabs } from '@/components/native-chat/session/status/structured-agent-session-tabs'
import { useAllAgentPaneThreads } from '@/components/activity/threads/use-agent-pane-threads'
import { useStructuredChatTabNames } from '@/runtime/native-chat/naming/structured-chat-name-observation'
import {
  sessionPhaseKey,
  useStructuredSessionPhases
} from '@/components/sidebar-chats/use-structured-session-phases'
import { useSidebarChatVisibility } from '@/components/sidebar-chats/sidebar-chat-visibility'
import { projectOf, toRowSources } from '@/components/sidebar-chats/sidebar-chat-row-sources'
import {
  buildSidebarChatRows,
  sidebarChatRowKey,
  sidebarProjectId,
  type SidebarChatRow,
  type SidebarProject
} from '@/components/sidebar-chats/sidebar-chat-rows'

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

export type SidebarChatListModel = Readonly<{
  rows: readonly SidebarChatRow[]
  allRows: readonly SidebarChatRow[]
  openRowKey: string | null
}>

export function useSidebarChatRowsModel(): SidebarChatListModel {
  const tabs = useAppStore((s) => getStructuredAgentSessionTabs(s.unifiedTabsByWorktree))
  const repos = useAppStore((s) => s.repos)
  const worktreesByRepo = useAppStore((s) => s.worktreesByRepo)
  const openChat = useAppStore(selectOpenChat)
  const names = useStructuredChatTabNames()
  const { allThreads } = useAllAgentPaneThreads({ inbox: true })
  const visibility = useSidebarChatVisibility()
  const folderWorkspaces = useAppStore((s) => s.folderWorkspaces)
  const prCache = useAppStore((s) => s.prCache)
  const workspaceStatuses = useAppStore((s) => s.workspaceStatuses)
  const baseSources = React.useMemo(
    () =>
      toRowSources({
        tabs,
        threads: allThreads,
        names,
        repos,
        worktreesByRepo,
        visibility,
        state: { ...useAppStore.getState(), folderWorkspaces, prCache, workspaceStatuses }
      }),
    [
      tabs,
      allThreads,
      names,
      repos,
      worktreesByRepo,
      visibility,
      folderWorkspaces,
      prCache,
      workspaceStatuses
    ]
  )
  const phases = useStructuredSessionPhases(
    React.useMemo(() => baseSources.map((entry) => entry.source.address), [baseSources])
  )
  const sources = React.useMemo(
    () =>
      baseSources.map((entry) => ({
        ...entry.source,
        lifecycle: phases.get(sessionPhaseKey(entry.source.address)) ?? null
      })),
    [baseSources, phases]
  )
  const openSource = openChat
    ? sources.find(
        (source) => JSON.stringify([source.address.workspaceId, source.address.tabId]) === openChat
      )
    : undefined
  const openRowKey = openSource ? sidebarChatRowKey(openSource.hostKey, openSource.address) : null
  const allRows = React.useMemo(
    () => buildSidebarChatRows(sources, openRowKey),
    [sources, openRowKey]
  )
  const rows = React.useMemo(() => {
    const visibleKeys = new Set(
      baseSources
        .filter((entry) => entry.visible)
        .map((entry) => sidebarChatRowKey(entry.source.hostKey, entry.source.address))
    )
    return allRows.filter((row) => visibleKeys.has(row.key))
  }, [allRows, baseSources])
  return React.useMemo(() => ({ rows, allRows, openRowKey }), [rows, allRows, openRowKey])
}
