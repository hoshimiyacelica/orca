import React from 'react'
import { EyeOff, Pencil, SlidersHorizontal, Trash2 } from 'lucide-react'
import { DropdownMenuItem, DropdownMenuSeparator } from '@/components/ui/dropdown-menu'
import { useTranslate } from '@/i18n/use-translate'
import { WslMoveProjectMenuItem } from '@/components/wsl-move/WslMoveProjectMenuItem'
import { WslMovedRepoUseHereMenuItem } from '@/components/wsl-move/WslMovedUseHereMenuItem'
import type { Repo } from '@shared/repository/repo-types'
import { setProjectHidden } from '@/components/sidebar/hidden-projects/set-project-hidden'
import { openProjectEdit } from '@/components/project-edit/project-edit-request'
import '@/i18n/ja-overrides-catalog'

export function ProjectMenuLeadingItems({
  repo,
  onOpenRepoSettings
}: {
  repo: Repo
  onOpenRepoSettings: (projectId: string) => void
}): React.JSX.Element {
  const t = useTranslate()
  return (
    <>
      <DropdownMenuItem onSelect={() => openProjectEdit(repo)}>
        <Pencil className="size-3.5" />
        {t('overrides.projectEdit.menuItem', 'Edit project…')}
      </DropdownMenuItem>
      <DropdownMenuItem onSelect={() => onOpenRepoSettings(repo.id)}>
        <SlidersHorizontal className="size-3.5" />
        {t('auto.components.sidebar.WorktreeList.2cdffbc728', 'Project Settings')}
      </DropdownMenuItem>
    </>
  )
}

export function ProjectMenuTrailingItems({
  repo,
  hostRepos,
  label,
  onRemoveProject
}: {
  repo: Repo
  hostRepos?: ReadonlyMap<string, Repo>
  label: string
  onRemoveProject: (repo: Repo) => void
}): React.JSX.Element {
  const t = useTranslate()
  return (
    <>
      <WslMoveProjectMenuItem repo={repo} />
      <WslMovedRepoUseHereMenuItem repo={repo} />
      <DropdownMenuSeparator />
      <DropdownMenuItem
        onSelect={() =>
          void setProjectHidden(hostRepos ? [...hostRepos.values()] : [repo], true, label)
        }
      >
        <EyeOff className="size-3.5" />
        {t('sidebar.hiddenProjects.hideFromSidebar', 'Hide from Sidebar')}
      </DropdownMenuItem>
      <DropdownMenuItem variant="destructive" onSelect={() => onRemoveProject(repo)}>
        <Trash2 className="size-3.5" />
        {t('auto.components.sidebar.WorktreeList.c83968f87f', 'Remove Project')}
      </DropdownMenuItem>
    </>
  )
}
