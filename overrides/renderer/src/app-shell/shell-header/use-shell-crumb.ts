import { selectWorktreeCenterMode } from '@/app-shell/shell-center-mode'
import type { AppChromeLayout } from '@/app-shell/chrome/use-app-chrome-layout'
import { useSidebarChatRows } from '@/components/sidebar-chats/use-sidebar-chat-rows'
import { useStructuredChatTabNames } from '@/runtime/native-chat/naming/structured-chat-name-observation'
import { projectedStructuredChatTabSavedName } from '@/runtime/native-chat/naming/structured-chat-tab-name'
import { selectActiveTabForWorktree } from '@/store/slices/tabs/active-tab-selection'
import { useAppStore } from '@/store/index'
import { getRepoExecutionHostId } from '@shared/execution-host/execution-host'
import { getRepoIdFromWorktreeId } from '@shared/worktree/id'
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
  const repos = useAppStore((s) => s.repos)
  const worktreesByRepo = useAppStore((s) => s.worktreesByRepo)
  const names = useStructuredChatTabNames()
  const { rows, openRowKey } = useSidebarChatRows()

  const openRow = openRowKey ? (rows.find((row) => row.key === openRowKey) ?? null) : null
  const worktreeRepoId = activeWorktreeId ? getRepoIdFromWorktreeId(activeWorktreeId) : null
  const projectKey = openRow?.project ?? null
  const repo =
    repos.find((candidate) =>
      projectKey
        ? candidate.id === projectKey.repoId &&
          getRepoExecutionHostId(candidate) === projectKey.hostId
        : candidate.id === worktreeRepoId
    ) ?? null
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
