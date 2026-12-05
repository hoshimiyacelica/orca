import { selectWorktreeCenterMode } from '@/app-shell/shell-center-mode'
import type { AppChromeLayout } from '@/app-shell/chrome/use-app-chrome-layout'
import { groupReposById, resolveRepo } from '@/components/sidebar-chats/sidebar-chat-row-sources'
import { useSidebarChatRows } from '@/components/sidebar-chats/sidebar-chat-rows-context'
import { useStructuredChatTabNames } from '@/runtime/native-chat/naming/structured-chat-name-observation'
import { projectedStructuredChatTabSavedName } from '@/runtime/native-chat/naming/structured-chat-tab-name'
import { selectActiveTabForWorktree } from '@/store/slices/tabs/active-tab-selection'
import { useAppStore } from '@/store/index'
import { resolveStructuredAgentSessionOwner } from '@/runtime/native-chat/session-ownership/structured-agent-session-owner'
import { isStructuredTab } from '@shared/agent-session/view/structured-agent-session-tab'
import {
  deriveShellCrumb,
  deriveThreadCrumb,
  projectCrumbOf,
  type ShellCrumb
} from '@/app-shell/shell-header/shell-header-model'

export function useShellCrumb(
  layout: Pick<AppChromeLayout, 'activeView' | 'creationLayoutActive' | 'hasActiveWorktree'>
): ShellCrumb {
  const activeWorktreeId = useAppStore((s) => s.activeWorktreeId)
  const centerMode = useAppStore((s) =>
    s.activeWorktreeId ? selectWorktreeCenterMode(s, s.activeWorktreeId) : 'workspace'
  )
  const activeTab = useAppStore((s) =>
    s.activeWorktreeId ? selectActiveTabForWorktree(s, s.activeWorktreeId) : null
  )
  const workspaceOwner = useAppStore((s) =>
    s.activeWorktreeId ? resolveStructuredAgentSessionOwner(s, s.activeWorktreeId) : null
  )
  const repos = useAppStore((s) => s.repos)
  const worktreesByRepo = useAppStore((s) => s.worktreesByRepo)
  const names = useStructuredChatTabNames()
  const { allRows, openRowKey } = useSidebarChatRows()

  const openRow = openRowKey ? (allRows.find((row) => row.key === openRowKey) ?? null) : null
  const repo = activeWorktreeId
    ? resolveRepo(
        activeWorktreeId,
        openRow?.project?.hostId ?? workspaceOwner,
        undefined,
        groupReposById(repos)
      )
    : null
  const worktree =
    repo && activeWorktreeId
      ? (worktreesByRepo[repo.id]?.find((candidate) => candidate.id === activeWorktreeId) ?? null)
      : null
  const savedName =
    activeTab && isStructuredTab(activeTab)
      ? projectedStructuredChatTabSavedName(activeTab, names)
      : null

  return deriveShellCrumb({
    activeView: layout.activeView,
    workspaceSurfaceShown: layout.hasActiveWorktree && !layout.creationLayoutActive,
    centerMode,
    project: projectCrumbOf(repo),
    worktreeLabel: worktree?.displayName ?? null,
    thread: deriveThreadCrumb(openRow, savedName)
  })
}
