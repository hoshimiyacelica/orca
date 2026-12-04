import type { ShellCenterMode } from '@/app-shell/shell-center-mode'
import type { SidebarChatRow, ThreadInboxState } from '@/components/sidebar-chats/sidebar-chat-rows'
import type { AppState } from '@/store/types'
import type { Repo } from '@shared/repository/repo-types'

export type ShellProjectCrumb = Readonly<{
  repo: Repo
  name: string
}>

export type ShellThreadCrumb = Readonly<{
  title: string | null
  state: ThreadInboxState
  subagents: Readonly<{ total: number; running: number }>
}>

export type ShellCrumb =
  | Readonly<{ kind: 'chat'; project: ShellProjectCrumb | null; thread: ShellThreadCrumb }>
  | Readonly<{ kind: 'workspace'; project: ShellProjectCrumb | null; worktreeLabel: string | null }>
  | Readonly<{ kind: 'page'; view: Exclude<AppState['activeView'], 'terminal'> }>
  | Readonly<{ kind: 'none' }>

export type ShellCrumbInput = Readonly<{
  activeView: AppState['activeView']
  workspaceSurfaceShown: boolean
  centerMode: ShellCenterMode
  project: ShellProjectCrumb | null
  worktreeLabel: string | null
  thread: ShellThreadCrumb
}>

export function projectCrumbOf(repo: Repo | null): ShellProjectCrumb | null {
  return repo ? { repo, name: repo.displayName } : null
}

export function deriveThreadCrumb(
  row: SidebarChatRow | null,
  savedName: string | null
): ShellThreadCrumb {
  const children = row?.children ?? []
  return {
    title: savedName,
    state: row?.state ?? { kind: 'idle' },
    subagents: {
      total: children.length,
      running: children.filter((child) => child.state.kind === 'running').length
    }
  }
}

export function deriveShellCrumb(input: ShellCrumbInput): ShellCrumb {
  if (input.activeView !== 'terminal') {
    return { kind: 'page', view: input.activeView }
  }
  if (!input.workspaceSurfaceShown) {
    return { kind: 'none' }
  }
  return input.centerMode === 'chat'
    ? { kind: 'chat', project: input.project, thread: input.thread }
    : {
        kind: 'workspace',
        project: input.project,
        worktreeLabel: input.worktreeLabel === input.project?.name ? null : input.worktreeLabel
      }
}
