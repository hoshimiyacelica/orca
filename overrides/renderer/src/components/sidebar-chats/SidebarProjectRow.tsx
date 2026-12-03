import React from 'react'
import { ChevronRight, Plus } from 'lucide-react'
import { cn } from '@/lib/class-names'
import { useAppStore } from '@/store'
import { useTranslate } from '@/i18n/use-translate'
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuTrigger
} from '@/components/ui/dropdown-menu'
import { openHeaderCreateComposer } from '@/components/sidebar/worktree-list/rows/header-create-workspace-target'
import {
  ProjectMenuLeadingItems,
  ProjectMenuTrailingItems
} from '@/components/project-menu/project-menu-items'
import { getRepoExecutionHostId } from '@shared/execution-host/execution-host'
import type { Repo } from '@shared/repository/repo-types'
import type { SidebarCollapsedProjectState } from '@/components/sidebar-chats/sidebar-chat-rows'
import { ProjectGlyph } from '@/components/sidebar-chats/ProjectGlyph'
import {
  SidebarAttentionLabel,
  SidebarRunningSpinner
} from '@/components/sidebar-chats/SidebarChatStatusGlyph'
import {
  SIDEBAR_CHAT_ROW_HEIGHT_CLASS,
  SIDEBAR_ROW_SURFACE_CLASS
} from '@/components/sidebar-chats/sidebar-chat-row-styles'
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

export const SidebarProjectRow = React.memo(function SidebarProjectRow({
  repo,
  collapsed,
  collapsedState,
  onToggle
}: {
  repo: Repo
  collapsed: boolean
  collapsedState: SidebarCollapsedProjectState | null
  onToggle: () => void
}): React.JSX.Element {
  const t = useTranslate()
  const [menuPoint, setMenuPoint] = React.useState<MenuPoint | null>(null)
  const newChatLabel = t('overrides.sidebarChats.newChatInProject', 'New chat in this project')
  const trailingState = collapsed ? collapsedState : null
  return (
    <div className="relative">
      <div
        role="button"
        tabIndex={0}
        aria-expanded={!collapsed}
        data-sidebar-project-row=""
        onClick={onToggle}
        onKeyDown={(event) => {
          if (
            event.target === event.currentTarget &&
            (event.key === 'Enter' || event.key === ' ')
          ) {
            event.preventDefault()
            onToggle()
          }
        }}
        onContextMenu={(event) => {
          event.preventDefault()
          setMenuPoint(menuPointFor(event))
        }}
        className={cn(
          'group/project-row relative flex cursor-pointer select-none items-center pr-1 pl-2 text-[13px] font-medium text-worktree-sidebar-foreground',
          SIDEBAR_CHAT_ROW_HEIGHT_CLASS,
          SIDEBAR_ROW_SURFACE_CLASS
        )}
      >
        <div className="flex min-w-0 flex-1 items-center gap-2">
          <span className="flex size-4 shrink-0 items-center justify-center">
            <ProjectGlyph
              repo={repo}
              className="group-hover/project-row:hidden group-focus-visible/project-row:hidden group-has-[:focus-visible]/project-row:hidden"
            />
            <ChevronRight
              aria-hidden
              className={cn(
                'hidden size-4 text-muted-foreground group-hover/project-row:block group-focus-visible/project-row:block group-has-[:focus-visible]/project-row:block',
                !collapsed && 'rotate-90'
              )}
            />
          </span>
          <span className="truncate">{repo.displayName}</span>
        </div>
        <div className="ml-1 flex h-6 min-w-6 shrink-0 items-center justify-end">
          <Tooltip>
            <TooltipTrigger asChild>
              <button
                type="button"
                aria-label={newChatLabel}
                onClick={(event) => {
                  event.stopPropagation()
                  openHeaderCreateComposer(repo, { pinHost: true })
                }}
                onKeyDown={(event) => event.stopPropagation()}
                onContextMenu={(event) => event.stopPropagation()}
                className="hidden size-6 items-center justify-center rounded text-muted-foreground transition-colors hover:bg-foreground/10 hover:text-foreground focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring group-hover/project-row:flex group-focus-visible/project-row:flex group-has-[:focus-visible]/project-row:flex"
              >
                <Plus className="size-4" />
              </button>
            </TooltipTrigger>
            <TooltipContent side="bottom" sideOffset={6}>
              {newChatLabel}
            </TooltipContent>
          </Tooltip>
          {trailingState ? (
            <span className="flex items-center group-hover/project-row:hidden group-focus-visible/project-row:hidden group-has-[:focus-visible]/project-row:hidden">
              {trailingState.kind === 'attention' ? (
                <SidebarAttentionLabel reason={trailingState.reason} />
              ) : (
                <SidebarRunningSpinner />
              )}
            </span>
          ) : null}
        </div>
      </div>
      {menuPoint ? (
        <ProjectRowMenu repo={repo} point={menuPoint} onClose={() => setMenuPoint(null)} />
      ) : null}
    </div>
  )
})
