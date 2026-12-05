import { useAppStore } from '@/store'
import type { SidebarChatGroupKey } from '@/components/sidebar-chats/sidebar-chat-groups'
import {
  sidebarProjectId,
  type SidebarProject,
  type SidebarProjectKey
} from '@/components/sidebar-chats/sidebar-chat-rows'
import {
  openNewChatInWorktree,
  openProjectNewChat
} from '@/components/sidebar-chats/open-project-new-chat'
import { getRepoIdFromWorktreeId } from '@shared/worktree/id'

export function projectOfGroupKey(
  key: SidebarChatGroupKey,
  projectsById: ReadonlyMap<string, SidebarProject>
): SidebarProject | null {
  const projectKey: SidebarProjectKey | null =
    key.kind === 'project' || key.kind === 'worktree' ? key.project : null
  return projectKey ? (projectsById.get(sidebarProjectId(projectKey)) ?? null) : null
}

export function newChatActionOf(
  key: SidebarChatGroupKey,
  projectsById: ReadonlyMap<string, SidebarProject>
): (() => void) | null {
  const project = projectOfGroupKey(key, projectsById)
  if (!project) {
    return null
  }
  if (key.kind === 'project') {
    return () => void openProjectNewChat(project.repo)
  }
  if (key.kind === 'worktree') {
    const { workspaceId } = key
    return () => {
      const worktree = useAppStore
        .getState()
        .worktreesByRepo[getRepoIdFromWorktreeId(workspaceId)]?.find(
          (candidate) => candidate.id === workspaceId
        )
      if (worktree) {
        void openNewChatInWorktree(worktree, project.key.hostId)
      }
    }
  }
  return null
}
