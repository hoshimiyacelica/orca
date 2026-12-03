import React from 'react'
import { Folder } from 'lucide-react'
import { cn } from '@/lib/class-names'
import { useTranslate } from '@/i18n/use-translate'
import { SidebarWorktreeListEmptyState } from '@/components/sidebar/worktree-list/listing/EmptyState'
import {
  groupRowsByProject,
  orderInboxRows,
  pageProjectRows,
  UNASSIGNED_PROJECT_ID,
  type SidebarChatRow as SidebarChatRowModel
} from '@/components/sidebar-chats/sidebar-chat-rows'
import {
  useSidebarChatView,
  useSidebarProjectCollapse
} from '@/components/sidebar-chats/sidebar-chats-view-state'
import {
  useSidebarChatRows,
  useSidebarProjects
} from '@/components/sidebar-chats/use-sidebar-chat-rows'
import { SidebarChatRow } from '@/components/sidebar-chats/SidebarChatRow'
import { SidebarProjectRow } from '@/components/sidebar-chats/SidebarProjectRow'
import {
  SIDEBAR_CHAT_ROW_HEIGHT_CLASS,
  SIDEBAR_CHAT_ROW_INDENT_CLASS,
  SIDEBAR_EXPAND_TRANSITION_CLASS,
  SIDEBAR_ROW_SURFACE_CLASS
} from '@/components/sidebar-chats/sidebar-chat-row-styles'
import { useSidebarChatReveal } from '@/components/sidebar-chats/use-sidebar-chat-reveal'
import '@/i18n/ja-overrides-catalog'

function ProjectThreadList({
  projectId,
  rows,
  openRowKey
}: {
  projectId: string
  rows: readonly SidebarChatRowModel[]
  openRowKey: string | null
}): React.JSX.Element {
  const t = useTranslate()
  const [extraPages, setExtraPages] = React.useState(0)
  const page = pageProjectRows(rows, extraPages, openRowKey)
  const pagerClass = cn(
    'text-left text-[12px] text-muted-foreground hover:text-foreground',
    SIDEBAR_CHAT_ROW_HEIGHT_CLASS,
    SIDEBAR_ROW_SURFACE_CLASS,
    'hover:bg-transparent'
  )
  return (
    <div data-sidebar-project-threads={projectId}>
      {page.rows.map((row) => (
        <SidebarChatRow key={row.key} row={row} open={row.key === openRowKey} nested />
      ))}
      {page.canShowMore || page.canShowLess ? (
        <div className="flex items-center gap-1">
          {page.canShowMore ? (
            <button
              type="button"
              className={cn(pagerClass, 'flex-1 pr-2', SIDEBAR_CHAT_ROW_INDENT_CLASS)}
              onClick={() => setExtraPages(extraPages + 1)}
            >
              {t('overrides.sidebarChats.showMore', 'Show more')}
            </button>
          ) : null}
          {page.canShowLess ? (
            <button
              type="button"
              className={cn(
                pagerClass,
                page.canShowMore ? 'px-2' : cn('flex-1 pr-2', SIDEBAR_CHAT_ROW_INDENT_CLASS)
              )}
              onClick={() => setExtraPages(0)}
            >
              {t('overrides.sidebarChats.showLess', 'Show less')}
            </button>
          ) : null}
        </div>
      ) : null}
    </div>
  )
}

function ExpandRegion({
  expanded,
  children
}: {
  expanded: boolean
  children: React.ReactNode
}): React.JSX.Element {
  return (
    <div
      className={cn(
        SIDEBAR_EXPAND_TRANSITION_CLASS,
        expanded ? 'grid-rows-[1fr] opacity-100' : 'grid-rows-[0fr] opacity-0'
      )}
      inert={!expanded || undefined}
    >
      <div className="min-h-0 overflow-hidden">{children}</div>
    </div>
  )
}

function UnassignedProjectRow({
  collapsed,
  onToggle
}: {
  collapsed: boolean
  onToggle: () => void
}): React.JSX.Element {
  const t = useTranslate()
  return (
    <button
      type="button"
      aria-expanded={!collapsed}
      onClick={onToggle}
      className={cn(
        'flex w-full items-center gap-2 pr-1 pl-2 text-left text-[13px] font-medium text-worktree-sidebar-foreground',
        SIDEBAR_CHAT_ROW_HEIGHT_CLASS,
        SIDEBAR_ROW_SURFACE_CLASS
      )}
    >
      <Folder className="size-4 shrink-0 text-muted-foreground" />
      <span className="truncate">{t('overrides.sidebarChats.otherProjects', 'Other')}</span>
    </button>
  )
}

function ProjectsView({
  rows,
  openRowKey
}: {
  rows: readonly SidebarChatRowModel[]
  openRowKey: string | null
}): React.JSX.Element {
  const projects = useSidebarProjects()
  const { collapsed, toggle } = useSidebarProjectCollapse()
  const groups = React.useMemo(() => groupRowsByProject({ rows, projects }), [rows, projects])
  if (groups.projects.length === 0 && groups.unassigned.length === 0) {
    return <SidebarWorktreeListEmptyState hasFilters={false} onClearFilters={() => undefined} />
  }
  return (
    <>
      {groups.projects.map((group) => {
        const isCollapsed = collapsed.has(group.id)
        return (
          <div key={group.id} data-sidebar-project={group.id}>
            <SidebarProjectRow
              repo={group.repo}
              collapsed={isCollapsed}
              collapsedState={group.collapsedState}
              onToggle={() => toggle(group.id)}
            />
            <ExpandRegion expanded={!isCollapsed}>
              <ProjectThreadList projectId={group.id} rows={group.rows} openRowKey={openRowKey} />
            </ExpandRegion>
          </div>
        )
      })}
      {groups.unassigned.length > 0 ? (
        <div data-sidebar-project={UNASSIGNED_PROJECT_ID}>
          <UnassignedProjectRow
            collapsed={collapsed.has(UNASSIGNED_PROJECT_ID)}
            onToggle={() => toggle(UNASSIGNED_PROJECT_ID)}
          />
          <ExpandRegion expanded={!collapsed.has(UNASSIGNED_PROJECT_ID)}>
            <ProjectThreadList
              projectId={UNASSIGNED_PROJECT_ID}
              rows={groups.unassigned}
              openRowKey={openRowKey}
            />
          </ExpandRegion>
        </div>
      ) : null}
    </>
  )
}

function InboxView({
  rows,
  openRowKey
}: {
  rows: readonly SidebarChatRowModel[]
  openRowKey: string | null
}): React.JSX.Element {
  const t = useTranslate()
  const ordered = React.useMemo(() => orderInboxRows(rows), [rows])
  if (ordered.length === 0) {
    return (
      <p className="px-4 py-6 text-center text-[11px] text-muted-foreground">
        {t('overrides.sidebarChats.inboxEmpty', 'No chats yet')}
      </p>
    )
  }
  return (
    <>
      {ordered.map((row) => (
        <SidebarChatRow key={row.key} row={row} open={row.key === openRowKey} nested={false} />
      ))}
    </>
  )
}

export function SidebarChatList(): React.JSX.Element {
  const [view] = useSidebarChatView()
  const { rows, openRowKey } = useSidebarChatRows()
  const listRef = React.useRef<HTMLDivElement>(null)
  useSidebarChatReveal(listRef, { view, rows, openRowKey })
  return (
    <div
      ref={listRef}
      data-sidebar-chat-list={view}
      className="worktree-sidebar-scrollbar flex min-h-0 flex-1 flex-col overflow-y-auto overflow-x-hidden px-2 pb-2"
    >
      {view === 'inbox' ? (
        <InboxView rows={rows} openRowKey={openRowKey} />
      ) : (
        <ProjectsView rows={rows} openRowKey={openRowKey} />
      )}
    </div>
  )
}
