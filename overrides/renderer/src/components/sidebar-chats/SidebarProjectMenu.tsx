import React from 'react'
import { useAppStore } from '@/store'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuTrigger
} from '@/components/ui/dropdown-menu'
import {
  ProjectMenuLeadingItems,
  ProjectMenuTrailingItems
} from '@/components/project-menu/project-menu-items'
import { getRepoExecutionHostId } from '@shared/execution-host/execution-host'
import type { Repo } from '@shared/repository/repo-types'

export type MenuPoint = Readonly<{ x: number; y: number }>

function openRepoSettings(repoId: string): void {
  const { openSettingsTarget, openSettingsPage } = useAppStore.getState()
  openSettingsTarget({ pane: 'repo', repoId })
  openSettingsPage()
}

function confirmRemoveProject(repo: Repo): void {
  useAppStore.getState().openModal('confirm-remove-folder', {
    repoId: repo.id,
    displayName: repo.displayName,
    hostId: getRepoExecutionHostId(repo)
  })
}

export function menuPointFor(event: React.MouseEvent<HTMLElement>): MenuPoint {
  const bounds = event.currentTarget.getBoundingClientRect()
  const fromKeyboard = event.button !== 2 || (event.clientX === 0 && event.clientY === 0)
  return fromKeyboard
    ? { x: 8, y: bounds.height }
    : { x: event.clientX - bounds.left, y: event.clientY - bounds.top }
}

export function SidebarProjectMenu({
  repo,
  point,
  onClose
}: Readonly<{ repo: Repo; point: MenuPoint; onClose: () => void }>): React.JSX.Element {
  return (
    <DropdownMenu open modal={false} onOpenChange={(open) => (open ? undefined : onClose())}>
      <DropdownMenuTrigger asChild>
        <span
          aria-hidden
          className="pointer-events-none absolute size-0"
          style={{ left: point.x, top: point.y }}
        />
      </DropdownMenuTrigger>
      <DropdownMenuContent align="start" side="bottom" sideOffset={2} className="min-w-52">
        <ProjectMenuLeadingItems repo={repo} onOpenRepoSettings={openRepoSettings} />
        <ProjectMenuTrailingItems
          repo={repo}
          label={repo.displayName}
          onRemoveProject={confirmRemoveProject}
        />
      </DropdownMenuContent>
    </DropdownMenu>
  )
}
