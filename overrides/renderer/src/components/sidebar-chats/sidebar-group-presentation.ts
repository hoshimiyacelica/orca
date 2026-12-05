import type { WorkspaceStatus } from '@shared/worktree/types'

const DEFAULT_WORKSPACE_STATUS_TONE = 'text-foreground-tertiary'

const WORKSPACE_STATUS_TONE: Readonly<Record<string, string>> = {
  'in-progress': 'text-(--workspace-status-in-progress)',
  'in-review': 'text-(--workspace-status-in-review)',
  completed: 'text-(--workspace-status-done)'
}

export function workspaceStatusToneOf(status: WorkspaceStatus): string {
  return WORKSPACE_STATUS_TONE[status] ?? DEFAULT_WORKSPACE_STATUS_TONE
}
