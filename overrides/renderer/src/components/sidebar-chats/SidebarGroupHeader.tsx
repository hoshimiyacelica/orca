import React from 'react'
import { cn } from '@/lib/class-names'
import { FOCUS_RING_CLASS } from '@/components/ui/flat-surface-classes'
import { useTranslate } from '@/i18n/use-translate'
import { FadingText } from '@/components/fading-text/FadingText'
import { getWorkspaceStatusVisualMeta } from '@/components/sidebar/workspace-status/presentation/workspace-status'
import type { SidebarProject } from '@/components/sidebar-chats/sidebar-chat-rows'
import type { SidebarListNode } from '@/components/sidebar-chats/sidebar-list-plan'
import { PR_STATE_PRESENTATION } from '@/components/sidebar-chats/sidebar-pull-request-states'
import { INBOX_STATUS_PRESENTATION } from '@/components/sidebar-chats/SidebarChatStatusGlyph'
import { workspaceStatusToneOf } from '@/components/sidebar-chats/sidebar-group-presentation'
import { ProjectGlyph } from '@/components/sidebar-chats/ProjectGlyph'
import {
  BranchIcon,
  FolderIcon,
  PlusIcon,
  PullRequestIcon
} from '@/components/sidebar-chats/sidebar-chat-icons'
import { SidebarPullRequestMeta } from '@/components/sidebar-chats/SidebarPullRequestMeta'
import {
  menuPointFor,
  SidebarProjectMenu,
  type MenuPoint
} from '@/components/sidebar-chats/SidebarProjectMenu'
import { activateOnKey } from '@/components/sidebar-chats/sidebar-chat-row-parts'
import '@/i18n/ja-overrides-catalog'

type GroupNode = Extract<SidebarListNode, { kind: 'group' }>

const GLYPH_CLASS = 'size-[18px]'

function ProjectLetterGlyph({ name }: Readonly<{ name: string }>): React.JSX.Element {
  return (
    <span className="flex size-[18px] items-center justify-center rounded-[4px] bg-surface-filled text-[9px] leading-none font-semibold text-muted-foreground uppercase">
      {Array.from(name)[0] ?? ''}
    </span>
  )
}

function GroupGlyph({
  group,
  project
}: Readonly<{ group: GroupNode['group']; project: SidebarProject | null }>): React.JSX.Element {
  const { key } = group
  switch (key.kind) {
    case 'project':
      if (!project) {
        return <FolderIcon className={cn(GLYPH_CLASS, 'text-foreground-tertiary')} />
      }
      return project.repo.repoIcon ? (
        <ProjectGlyph repo={project.repo} className={GLYPH_CLASS} />
      ) : (
        <ProjectLetterGlyph name={project.repo.displayName} />
      )
    case 'worktree':
      return <BranchIcon className={cn('size-4', 'text-foreground-tertiary')} />
    case 'status': {
      const { icon: StatusGlyph } = getWorkspaceStatusVisualMeta(key.status)
      return <StatusGlyph className={cn(GLYPH_CLASS, workspaceStatusToneOf(key.status))} />
    }
    case 'pr':
      return (
        <PullRequestIcon className={cn(GLYPH_CLASS, PR_STATE_PRESENTATION[key.state].colorClass)} />
      )
  }
}

export const SidebarGroupHeader = React.memo(function SidebarGroupHeader({
  node,
  project,
  onToggle,
  onNewChat
}: Readonly<{
  node: GroupNode
  project: SidebarProject | null
  onToggle: () => void
  onNewChat: (() => void) | null
}>): React.JSX.Element {
  const t = useTranslate()
  const [menuPoint, setMenuPoint] = React.useState<MenuPoint | null>(null)
  const { group } = node
  const isWorktree = group.key.kind === 'worktree'
  const menuRepo = group.key.kind === 'project' && project ? project.repo : null
  const showCount = isWorktree || !node.open
  const newChatLabel = isWorktree
    ? t('overrides.sidebarChats.newChatInWorktree', 'New chat in this worktree')
    : t('overrides.sidebarChats.newChatInProject', 'New chat in this project')
  const pullRequest = isWorktree ? (group.rows[0]?.pullRequest ?? null) : null
  const dotStatus = node.collapsedStatus
  return (
    <div className="relative">
      <div
        role="button"
        tabIndex={0}
        aria-expanded={node.open}
        data-sidebar-group-header={group.key.kind}
        className={cn(
          'group/gh flex h-8 min-w-0 cursor-default items-center rounded-[6px] pr-1 select-none hover:bg-surface-hover active:bg-surface-pressed',
          FOCUS_RING_CLASS
        )}
        onClick={onToggle}
        onKeyDown={(event) => activateOnKey(event, onToggle)}
        onContextMenu={
          menuRepo
            ? (event) => {
                event.preventDefault()
                setMenuPoint(menuPointFor(event))
              }
            : undefined
        }
      >
        <span className="relative flex h-8 w-[30px] shrink-0 items-center justify-center">
          <GroupGlyph group={group} project={project} />
          {dotStatus ? (
            <span
              aria-hidden
              data-sidebar-group-dot={dotStatus}
              className={cn(
                'absolute top-[5px] right-[3px] size-2 rounded-full bg-current shadow-[0_0_0_2px_var(--sidebar)]',
                INBOX_STATUS_PRESENTATION[dotStatus].colorClass
              )}
            />
          ) : null}
        </span>
        <FadingText
          className={cn(
            'text-[13px] leading-[18px]',
            isWorktree ? 'text-muted-foreground' : 'font-medium text-foreground'
          )}
        >
          {group.label}
        </FadingText>
        {group.hostLabel ? (
          <span className="ml-1 shrink-0 text-[11px] text-foreground-tertiary">
            {group.hostLabel}
          </span>
        ) : null}
        <span className="flex-1" />
        {pullRequest ? (
          <SidebarPullRequestMeta state={pullRequest.state} number={pullRequest.number} />
        ) : null}
        <span className="relative flex h-7 min-w-7 shrink-0 items-center justify-center">
          {showCount ? (
            <span
              className={cn(
                'text-[11px] leading-[14px] text-foreground-tertiary tabular-nums transition-opacity duration-150 ease-in-out',
                onNewChat &&
                  'group-focus-within/gh:opacity-0 group-hover/gh:opacity-0 [@media(hover:none)]:opacity-0'
              )}
            >
              {node.rowCount}
            </span>
          ) : null}
          {onNewChat ? (
            <button
              type="button"
              title={newChatLabel}
              aria-label={newChatLabel}
              className="absolute inset-0 flex items-center justify-center rounded-[4px] text-muted-foreground opacity-0 transition-opacity duration-150 ease-in-out group-focus-within/gh:opacity-100 group-hover/gh:opacity-100 hover:bg-surface-hover hover:text-foreground focus-visible:opacity-100 [@media(hover:none)]:opacity-100"
              onClick={(event) => {
                event.stopPropagation()
                onNewChat()
              }}
              onKeyDown={(event) => event.stopPropagation()}
              onContextMenu={(event) => event.stopPropagation()}
            >
              <PlusIcon className="size-4" />
            </button>
          ) : null}
        </span>
      </div>
      {menuPoint && menuRepo ? (
        <SidebarProjectMenu repo={menuRepo} point={menuPoint} onClose={() => setMenuPoint(null)} />
      ) : null}
    </div>
  )
})
