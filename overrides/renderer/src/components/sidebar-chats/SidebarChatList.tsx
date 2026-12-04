import React from 'react'
import { cn } from '@/lib/class-names'
import {
  groupRowsByProject,
  pinnedFirst,
  sidebarProjectId,
  type SidebarChatRow
} from '@/components/sidebar-chats/sidebar-chat-rows'
import {
  activitySections,
  splitDone,
  visibleChatOrder
} from '@/components/sidebar-chats/sidebar-chat-projections'
import {
  useSidebarChatView,
  useSidebarProjectCollapse
} from '@/components/sidebar-chats/sidebar-chats-view-state'
import {
  useSidebarChatRows,
  useSidebarProjects
} from '@/components/sidebar-chats/use-sidebar-chat-rows'
import {
  useSidebarChatMarks,
  useSidebarDoneOpen
} from '@/components/sidebar-chats/sidebar-chat-marks'
import {
  SidebarProjectsSection,
  type SidebarRowContext
} from '@/components/sidebar-chats/SidebarProjectsSection'
import {
  SidebarActivitySection,
  SidebarDoneBar
} from '@/components/sidebar-chats/SidebarActivitySection'
import {
  SidebarChatHoverCard,
  type SidebarChatHoverEntry
} from '@/components/sidebar-chats/SidebarChatHoverCard'
import { setSidebarChatHover } from '@/components/sidebar-chats/sidebar-chat-hover'
import { useCtrlHeld } from '@/components/sidebar-chats/use-ctrl-held'
import { useMinuteClock } from '@/components/sidebar-chats/use-minute-clock'
import {
  jumpNumbersOf,
  publishVisibleChatOrder
} from '@/components/sidebar-chats/visible-chat-order'
import { useSidebarChatReveal } from '@/components/sidebar-chats/use-sidebar-chat-reveal'
import '@/i18n/ja-overrides-catalog'

const NO_EXTRA_PAGES: Readonly<Record<string, number>> = {}

function hoverKeyOf(target: EventTarget): HTMLElement | null {
  if (!(target instanceof Element) || target.closest('.chip') || target.closest('.hact')) {
    return null
  }
  return target.closest<HTMLElement>('[data-hc]')
}

function showHoverFor(target: EventTarget): void {
  const element = hoverKeyOf(target)
  const key = element?.getAttribute('data-hc')
  setSidebarChatHover(element && key ? { key, element, shownAt: Date.now() } : null)
}

function useHoverEntries(
  rows: readonly SidebarChatRow[],
  projectNames: ReadonlyMap<string, string>
): (key: string) => SidebarChatHoverEntry | null {
  const entries = React.useMemo(() => {
    const byKey = new Map<string, SidebarChatHoverEntry>()
    for (const row of rows) {
      const project = row.project ? (projectNames.get(sidebarProjectId(row.project)) ?? null) : null
      const base = {
        lastActivityAt: row.lastActivityAt,
        project,
        branch: row.branch,
        worktree: row.worktreeLabel
      }
      byKey.set(row.key, {
        ...base,
        title: row.title,
        state: row.state,
        childCount: row.children.length
      })
      for (const child of row.children) {
        byKey.set(child.key, { ...base, title: child.title, state: child.state, childCount: 0 })
      }
    }
    return byKey
  }, [rows, projectNames])
  return React.useCallback((key: string) => entries.get(key) ?? null, [entries])
}

export function SidebarChatList(): React.JSX.Element {
  const [view] = useSidebarChatView()
  const { rows, openRowKey } = useSidebarChatRows()
  const projects = useSidebarProjects()
  const marks = useSidebarChatMarks()
  const { collapsed, toggle } = useSidebarProjectCollapse()
  const [doneOpen, setDoneOpen] = useSidebarDoneOpen()
  const [earlierOpen, setEarlierOpen] = React.useState(false)
  const [extraPages, setExtraPages] = React.useState(NO_EXTRA_PAGES)
  const [closedChildren, setClosedChildren] = React.useState<ReadonlySet<string>>(() => new Set())
  const ctrlHeld = useCtrlHeld()
  const now = useMinuteClock()
  const listRef = React.useRef<HTMLDivElement>(null)
  useSidebarChatReveal(listRef, { view, rows, openRowKey })

  const split = React.useMemo(() => splitDone(rows, marks.done), [rows, marks.done])
  const doneRows = React.useMemo(
    () => pinnedFirst(split.done, marks.pinned),
    [split.done, marks.pinned]
  )
  const groups = React.useMemo(
    () => groupRowsByProject({ rows: split.live, projects, pinned: marks.pinned }),
    [split.live, projects, marks.pinned]
  )
  const sections = React.useMemo(
    () => activitySections(split.live, now, marks.pinned),
    [split.live, marks.pinned, now]
  )
  const projectNames = React.useMemo(
    () =>
      new Map(projects.map((project) => [sidebarProjectId(project.key), project.repo.displayName])),
    [projects]
  )
  const projectNameOf = React.useCallback(
    (row: SidebarChatRow) =>
      row.project ? (projectNames.get(sidebarProjectId(row.project)) ?? null) : null,
    [projectNames]
  )

  const visible = React.useMemo(
    () =>
      view === 'projects'
        ? visibleChatOrder({
            view,
            groups,
            collapsed,
            extraPages,
            openRowKey,
            closedChildren
          })
        : visibleChatOrder({
            view,
            sections,
            earlierOpen,
            done: doneRows,
            doneOpen,
            closedChildren
          }),
    [
      view,
      groups,
      collapsed,
      extraPages,
      openRowKey,
      closedChildren,
      sections,
      earlierOpen,
      doneRows,
      doneOpen
    ]
  )
  const jumpNumbers = React.useMemo(() => jumpNumbersOf(visible), [visible])
  React.useEffect(() => {
    publishVisibleChatOrder(visible)
    return () => publishVisibleChatOrder(null)
  }, [visible])
  React.useEffect(() => setSidebarChatHover(null), [view])

  const toggleChildren = React.useCallback((rowKey: string) => {
    setClosedChildren((previous) => {
      const next = new Set(previous)
      if (!next.delete(rowKey)) {
        next.add(rowKey)
      }
      return next
    })
  }, [])
  const changeExtraPages = React.useCallback((projectId: string, pages: number) => {
    setExtraPages((previous) => ({ ...previous, [projectId]: pages }))
  }, [])
  const context: SidebarRowContext = React.useMemo(
    () => ({ marks, openRowKey, closedChildren, onToggleChildren: toggleChildren, jumpNumbers }),
    [marks, openRowKey, closedChildren, toggleChildren, jumpNumbers]
  )
  const lookupHover = useHoverEntries(rows, projectNames)

  return (
    <div
      ref={listRef}
      data-sidebar-chat-list={view}
      className={cn('ob ob-list', ctrlHeld && 'mod')}
      onMouseOver={(event) => showHoverFor(event.target)}
      onMouseLeave={() => setSidebarChatHover(null)}
      onFocus={(event) => showHoverFor(event.target)}
      onBlur={() => setSidebarChatHover(null)}
    >
      <div className="scroll">
        {view === 'projects' ? (
          <SidebarProjectsSection
            groups={groups}
            collapsed={collapsed}
            onToggleProject={toggle}
            extraPages={extraPages}
            onExtraPagesChange={changeExtraPages}
            context={context}
          />
        ) : (
          <SidebarActivitySection
            sections={sections}
            earlierOpen={earlierOpen}
            onToggleEarlier={() => setEarlierOpen(!earlierOpen)}
            context={context}
            projectNameOf={projectNameOf}
          />
        )}
      </div>
      {view === 'inbox' ? (
        <SidebarDoneBar
          rows={doneRows}
          open={doneOpen}
          onToggle={() => setDoneOpen(!doneOpen)}
          context={context}
          projectNameOf={projectNameOf}
        />
      ) : null}
      <SidebarChatHoverCard lookup={lookupHover} />
    </div>
  )
}
