import React from 'react'
import { cn } from '@/lib/class-names'
import { useTranslate } from '@/i18n/use-translate'
import { SidebarWorktreeListEmptyState } from '@/components/sidebar/worktree-list/listing/EmptyState'
import {
  pageProjectRows,
  UNASSIGNED_PROJECT_ID,
  type SidebarChatRow as SidebarChatRowModel,
  type SidebarProjectGroups
} from '@/components/sidebar-chats/sidebar-chat-rows'
import type { SidebarChatMarks } from '@/components/sidebar-chats/sidebar-chat-marks'
import { SidebarChatRow } from '@/components/sidebar-chats/SidebarChatRow'
import { SidebarProjectRow } from '@/components/sidebar-chats/SidebarProjectRow'
import { ChevronIcon, FolderIcon } from '@/components/sidebar-chats/sidebar-chat-icons'
import { activateOnKey } from '@/components/sidebar-chats/sidebar-chat-row-parts'
import '@/i18n/ja-overrides-catalog'

export type SidebarRowContext = Readonly<{
  marks: SidebarChatMarks
  openRowKey: string | null
  closedChildren: ReadonlySet<string>
  onToggleChildren: (rowKey: string) => void
  jumpNumbers: ReadonlyMap<string, number>
}>

function ProjectThreadList({
  projectId,
  rows,
  extraPages,
  onExtraPagesChange,
  context
}: {
  projectId: string
  rows: readonly SidebarChatRowModel[]
  extraPages: number
  onExtraPagesChange: (projectId: string, pages: number) => void
  context: SidebarRowContext
}): React.JSX.Element {
  const t = useTranslate()
  const page = pageProjectRows(rows, extraPages, context.openRowKey)
  return (
    <div className="sub" data-sidebar-project-threads={projectId}>
      {page.rows.map((row) => (
        <SidebarChatRow
          key={row.key}
          row={row}
          open={row.key === context.openRowKey}
          marks={context.marks}
          childrenOpen={!context.closedChildren.has(row.key)}
          onToggleChildren={context.onToggleChildren}
          jumpNumbers={context.jumpNumbers}
        />
      ))}
      {page.canShowMore || page.canShowLess ? (
        <div className="pager">
          {page.canShowMore ? (
            <button
              type="button"
              className="first"
              onClick={() => onExtraPagesChange(projectId, extraPages + 1)}
            >
              {t('overrides.sidebarChats.showMore', 'Show more')}
            </button>
          ) : null}
          {page.canShowLess ? (
            <button
              type="button"
              className={page.canShowMore ? undefined : 'first'}
              onClick={() => onExtraPagesChange(projectId, 0)}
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
    <div className={cn('pexpand', expanded ? 'open' : 'shut')} inert={!expanded || undefined}>
      <div>{children}</div>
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
    <div
      role="button"
      tabIndex={0}
      aria-expanded={!collapsed}
      className="ph"
      onClick={onToggle}
      onKeyDown={(event) => activateOnKey(event, onToggle)}
    >
      <span className="ps">
        <span className="pglyph">
          <FolderIcon className="size-4 text-[var(--mut)]" />
        </span>
        <span className="pchev">
          <ChevronIcon />
        </span>
      </span>
      <span className="pn">{t('overrides.sidebarChats.otherProjects', 'Other')}</span>
    </div>
  )
}

export function SidebarProjectsSection({
  groups,
  collapsed,
  onToggleProject,
  extraPages,
  onExtraPagesChange,
  context
}: {
  groups: SidebarProjectGroups
  collapsed: ReadonlySet<string>
  onToggleProject: (projectId: string) => void
  extraPages: Readonly<Record<string, number>>
  onExtraPagesChange: (projectId: string, pages: number) => void
  context: SidebarRowContext
}): React.JSX.Element {
  if (groups.projects.length === 0 && groups.unassigned.length === 0) {
    return <SidebarWorktreeListEmptyState hasFilters={false} onClearFilters={() => undefined} />
  }
  return (
    <>
      {groups.projects.map((group) => {
        const isCollapsed = collapsed.has(group.id)
        return (
          <div
            key={group.id}
            className={cn('pj', !isCollapsed && 'open')}
            data-sidebar-project={group.id}
          >
            <SidebarProjectRow
              repo={group.repo}
              collapsed={isCollapsed}
              running={group.running}
              onToggle={() => onToggleProject(group.id)}
            />
            <ExpandRegion expanded={!isCollapsed}>
              <ProjectThreadList
                projectId={group.id}
                rows={group.rows}
                extraPages={extraPages[group.id] ?? 0}
                onExtraPagesChange={onExtraPagesChange}
                context={context}
              />
            </ExpandRegion>
          </div>
        )
      })}
      {groups.unassigned.length > 0 ? (
        <div
          className={cn('pj', !collapsed.has(UNASSIGNED_PROJECT_ID) && 'open')}
          data-sidebar-project={UNASSIGNED_PROJECT_ID}
        >
          <UnassignedProjectRow
            collapsed={collapsed.has(UNASSIGNED_PROJECT_ID)}
            onToggle={() => onToggleProject(UNASSIGNED_PROJECT_ID)}
          />
          <ExpandRegion expanded={!collapsed.has(UNASSIGNED_PROJECT_ID)}>
            <ProjectThreadList
              projectId={UNASSIGNED_PROJECT_ID}
              rows={groups.unassigned}
              extraPages={extraPages[UNASSIGNED_PROJECT_ID] ?? 0}
              onExtraPagesChange={onExtraPagesChange}
              context={context}
            />
          </ExpandRegion>
        </div>
      ) : null}
    </>
  )
}
