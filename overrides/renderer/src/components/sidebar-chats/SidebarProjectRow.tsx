import React from 'react'
import { useAppStore } from '@/store'
import { useTranslate } from '@/i18n/use-translate'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuTrigger
} from '@/components/ui/dropdown-menu'
import { openProjectNewChat } from '@/components/sidebar-chats/open-project-new-chat'
import {
  ProjectMenuLeadingItems,
  ProjectMenuTrailingItems
} from '@/components/project-menu/project-menu-items'
import { getRepoExecutionHostId } from '@shared/execution-host/execution-host'
import type { Repo } from '@shared/repository/repo-types'
import { ProjectGlyph } from '@/components/sidebar-chats/ProjectGlyph'
import { ChevronIcon, PlusIcon } from '@/components/sidebar-chats/sidebar-chat-icons'
import { BrailleSpinner } from '@/components/sidebar-chats/sidebar-chat-spinners'
import { activateOnKey } from '@/components/sidebar-chats/sidebar-chat-row-parts'
import '@/i18n/ja-overrides-catalog'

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

type MenuPoint = Readonly<{ x: number; y: number }>

function menuPointFor(event: React.MouseEvent<HTMLElement>): MenuPoint {
  const bounds = event.currentTarget.getBoundingClientRect()
  const fromKeyboard = event.button !== 2 || (event.clientX === 0 && event.clientY === 0)
  return fromKeyboard
    ? { x: 8, y: bounds.height }
    : { x: event.clientX - bounds.left, y: event.clientY - bounds.top }
}

function ProjectRowMenu({
  repo,
  point,
  onClose
}: {
  repo: Repo
  point: MenuPoint
  onClose: () => void
}): React.JSX.Element {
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

function ProjectLeading({ repo, running }: { repo: Repo; running: boolean }): React.JSX.Element {
  if (running) {
    return <BrailleSpinner />
  }
  if (repo.repoIcon) {
    return (
      <span className="pglyph">
        <ProjectGlyph repo={repo} />
      </span>
    )
  }
  return <span className="thumb">{Array.from(repo.displayName)[0] ?? ''}</span>
}

export const SidebarProjectRow = React.memo(function SidebarProjectRow({
  repo,
  collapsed,
  running,
  onToggle
}: {
  repo: Repo
  collapsed: boolean
  running: boolean
  onToggle: () => void
}): React.JSX.Element {
  const t = useTranslate()
  const [menuPoint, setMenuPoint] = React.useState<MenuPoint | null>(null)
  const newChatLabel = t('overrides.sidebarChats.newChatInProject', 'New chat in this project')
  return (
    <div className="relative">
      <div
        role="button"
        tabIndex={0}
        aria-expanded={!collapsed}
        data-sidebar-project-row=""
        className="ph"
        onClick={onToggle}
        onKeyDown={(event) => activateOnKey(event, onToggle)}
        onContextMenu={(event) => {
          event.preventDefault()
          setMenuPoint(menuPointFor(event))
        }}
      >
        <span className="ps">
          <ProjectLeading repo={repo} running={running} />
          <span className="pchev">
            <ChevronIcon />
          </span>
        </span>
        <span className="pn">{repo.displayName}</span>
        <button
          type="button"
          className="ib plus"
          title={newChatLabel}
          aria-label={newChatLabel}
          onClick={(event) => {
            event.stopPropagation()
            void openProjectNewChat(repo)
          }}
          onKeyDown={(event) => event.stopPropagation()}
          onContextMenu={(event) => event.stopPropagation()}
        >
          <PlusIcon />
        </button>
      </div>
      {menuPoint ? (
        <ProjectRowMenu repo={repo} point={menuPoint} onClose={() => setMenuPoint(null)} />
      ) : null}
    </div>
  )
})
