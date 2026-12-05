import type { SidebarChatGroupKey } from '@/components/sidebar-chats/sidebar-chat-groups'
import {
  sidebarProjectId,
  type SidebarProject,
  type SidebarProjectKey
} from '@/components/sidebar-chats/sidebar-chat-rows'
import {
  openNewChatInFolderWorkspace,
  openNewChatInWorkspace,
  openProjectNewChat
} from '@/components/sidebar-chats/open-project-new-chat'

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
  if (key.kind === 'project' && key.project?.kind === 'folder') {
    const { folderWorkspaceId } = key.project
    return () => void openNewChatInFolderWorkspace(folderWorkspaceId)
  }
  const project = projectOfGroupKey(key, projectsById)
  if (!project) {
    return null
  }
  if (key.kind === 'project') {
    return () => void openProjectNewChat(project.repo)
  }
  if (key.kind === 'worktree') {
    const { workspaceId } = key
    return () => void openNewChatInWorkspace(workspaceId, project.key.hostId)
  }
  return null
}
