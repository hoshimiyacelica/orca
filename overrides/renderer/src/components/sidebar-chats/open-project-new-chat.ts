import { toast } from 'sonner'
import { useAppStore } from '@/store'
import { translate } from '@/i18n/i18n'
import { activateAndRevealWorkspace } from '@/lib/workspace/activation/worktree-activation'
import { captureAgentTabLaunchContext } from '@/lib/agent-session/launch/pane/agent-tab-launch-context'
import { launchAgentInNewTabWithOutcome } from '@/lib/agent-session/launch/new-tab/launch-agent-in-new-tab'
import { resolveDefaultAgentForWorktreeNewTab } from '@/lib/agent-session/launch/shortcuts/agent-tab-shortcuts'
import { readNewAgentTabDefault } from '@/components/terminal/keyboard-shortcuts/terminal-agent-tab-shortcut'
import { openHeaderCreateComposer } from '@/components/sidebar/worktree-list/rows/header-create-workspace-target'
import {
  getRepoExecutionHostId,
  getWorktreeExecutionHostId,
  type ExecutionHostId
} from '@shared/execution-host/execution-host'
import { getRepoIdFromWorktreeId } from '@shared/worktree/id'
import { folderWorkspaceKey, parseWorkspaceKey } from '@shared/workspace/identity/workspace-scope'
import { getFolderWorkspaceHostId } from '@shared/folder-workspaces/folder-workspace-host-id'
import { createNonSecureContextUuid } from '@shared/identifiers/non-secure-context-uuid'
import type { Repo } from '@shared/repository/repo-types'
import type { Worktree } from '@shared/worktree/types'

function projectChatWorktree(
  worktrees: readonly Worktree[],
  repo: Repo,
  hostId: ExecutionHostId
): Worktree | null {
  const live = worktrees.filter(
    (worktree) => !worktree.isArchived && getWorktreeExecutionHostId(worktree, repo) === hostId
  )
  return live.find((worktree) => worktree.isMainWorktree) ?? live[0] ?? null
}

export async function openProjectNewChat(repo: Repo): Promise<void> {
  const hostId = getRepoExecutionHostId(repo)
  const worktree = projectChatWorktree(
    useAppStore.getState().worktreesByRepo[repo.id] ?? [],
    repo,
    hostId
  )
  if (!worktree) {
    openHeaderCreateComposer(repo, { pinHost: true })
    return
  }
  await openNewChatInWorkspace(worktree.id, hostId)
}

export async function openNewChatInFolderWorkspace(folderWorkspaceId: string): Promise<boolean> {
  const state = useAppStore.getState()
  const folder = state.folderWorkspaces.find(
    (candidate) => candidate.id === folderWorkspaceId && !candidate.isArchived
  )
  if (!folder) {
    return false
  }
  await openNewChatInWorkspace(
    folderWorkspaceKey(folder.id),
    getFolderWorkspaceHostId(folder, state.projectGroups)
  )
  return true
}

export async function openNewChat(): Promise<void> {
  const state = useAppStore.getState()
  const activeId = state.activeWorktreeId
  const activeScope = activeId ? parseWorkspaceKey(activeId) : null
  if (
    activeScope?.type === 'folder' &&
    (await openNewChatInFolderWorkspace(activeScope.folderWorkspaceId))
  ) {
    return
  }
  const repo =
    state.repos.find(
      (candidate) => candidate.id === (activeId ? getRepoIdFromWorktreeId(activeId) : '')
    ) ?? state.repos.find((candidate) => candidate.hiddenAt === undefined)
  if (!repo) {
    return
  }
  const hostId = getRepoExecutionHostId(repo)
  const active = activeId
    ? (state.worktreesByRepo[repo.id] ?? []).find(
        (worktree) => worktree.id === activeId && !worktree.isArchived
      )
    : undefined
  if (active) {
    await openNewChatInWorkspace(active.id, hostId)
    return
  }
  await openProjectNewChat(repo)
}

export async function openNewChatInWorkspace(
  workspaceId: string,
  hostId: ExecutionHostId
): Promise<void> {
  const activated = activateAndRevealWorkspace(workspaceId, {
    executionHostId: hostId,
    revealInSidebar: false,
    clearSidebarFilters: false
  })
  if (activated === false) {
    return
  }
  const context = captureAgentTabLaunchContext(workspaceId)
  const knownAgent = readNewAgentTabDefault(useAppStore.getState(), workspaceId)
  const agent =
    knownAgent ?? (await resolveDefaultAgentForWorktreeNewTab(useAppStore.getState, workspaceId))
  if (!agent || (!knownAgent && useAppStore.getState().activeWorktreeId !== workspaceId)) {
    context.focusIntent.cancel()
    if (!agent) {
      toast.message(
        translate(
          'auto.components.Terminal.5b2c1a9e44',
          'No agent CLI detected — install one or pick a default agent in Settings.'
        )
      )
    }
    return
  }
  launchAgentInNewTabWithOutcome({
    requestId: createNonSecureContextUuid(),
    focusIntent: context.focusIntent,
    agent,
    worktreeId: workspaceId,
    groupId: context.groupId,
    preferredSurface: 'chat',
    workspaceExecutionHostId: hostId
  })
}
