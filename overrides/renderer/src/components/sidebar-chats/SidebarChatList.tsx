import React from 'react'
import { useAppStore } from '@/store'
import { useTranslate } from '@/i18n/use-translate'
import { selectWorkspaceBoardStatuses } from '@/store/workspaces/status/host-workspace-status-columns'
import { sidebarProjectId, type SidebarChatRow } from '@/components/sidebar-chats/sidebar-chat-rows'
import type { SidebarSectionId } from '@/components/sidebar-chats/sidebar-chat-projections'
import { sidebarChatSortOf } from '@/components/sidebar-chats/sidebar-chat-groups'
import {
  planSidebarList,
  topGroupIdsOf,
  visibleChatOrder,
  type SidebarListNode
} from '@/components/sidebar-chats/sidebar-list-plan'
import { useProjectsCollapseShortcut } from '@/components/sidebar/worktree-list/controls/use-projects-collapse-shortcut'
import {
  useSidebarChatPreference,
  useSidebarGroupCollapse
} from '@/components/sidebar-chats/sidebar-chats-view-state'
import { useSidebarProjects } from '@/components/sidebar-chats/use-sidebar-chat-rows'
import { useSidebarChatRows } from '@/components/sidebar-chats/sidebar-chat-rows-context'
import { useSidebarChatMarks } from '@/components/sidebar-chats/sidebar-chat-marks'
import {
  SidebarListNodes,
  type SidebarListContext
} from '@/components/sidebar-chats/SidebarListNodes'
import {
  SidebarChatHoverCard,
  type SidebarChatHoverEntry
} from '@/components/sidebar-chats/SidebarChatHoverCard'
import { setSidebarChatHover } from '@/components/sidebar-chats/sidebar-chat-hover'
import { useCtrlHeld } from '@/components/sidebar-chats/use-ctrl-held'
import { useListEdgeFade } from '@/components/sidebar-chats/use-list-edge-fade'
import { useMinuteClock } from '@/components/sidebar-chats/use-minute-clock'
import {
  jumpNumbersOf,
  publishVisibleChatOrder
} from '@/components/sidebar-chats/visible-chat-order'
import { useSidebarChatReveal } from '@/components/sidebar-chats/use-sidebar-chat-reveal'
import '@/i18n/ja-overrides-catalog'

const EDGE_FADE_DEPTH_PX = 12
const NO_JUMP_NUMBERS: ReadonlyMap<string, number> = new Map()

function hoverElementOf(target: EventTarget): HTMLElement | null {
  if (
    !(target instanceof Element) ||
    target.closest('[data-sidebar-row-action]') ||
    window.matchMedia('(hover: none)').matches
  ) {
    return null
  }
  return target.closest<HTMLElement>('[data-hc]')
}

function showHoverFor(target: EventTarget): void {
  const element = hoverElementOf(target)
  const key = element?.getAttribute('data-hc')
  setSidebarChatHover(element && key ? { key, element, shownAt: Date.now() } : null)
}

function useHoverEntries(
  rows: readonly SidebarChatRow[]
): (key: string) => SidebarChatHoverEntry | null {
  const entries = React.useMemo(
    () =>
      new Map<string, SidebarChatHoverEntry>(
        rows.map((row) => [
          row.key,
          {
            title: row.title,
            reply: row.reply,
            lastActivityAt: row.lastActivityAt,
            state: row.state,
            place: row.place,
            pullRequest: row.pullRequest,
            worktree: row.worktreeLabel,
            runningSubagentCount: row.runningSubagentCount
          }
        ])
      ),
    [rows]
  )
  return React.useCallback((key: string) => entries.get(key) ?? null, [entries])
}

function useCollapseAllShortcut(
  nodes: readonly SidebarListNode[],
  collapsed: ReadonlySet<string>,
  setAll: (ids: readonly string[], collapse: boolean) => void
): void {
  const ids = React.useMemo(() => topGroupIdsOf(nodes), [nodes])
  const allCollapsed = ids.length > 0 && ids.every((id) => collapsed.has(id))
  const toggleAll = React.useCallback(() => setAll(ids, !allCollapsed), [ids, allCollapsed, setAll])
  useProjectsCollapseShortcut(ids.length > 0, toggleAll)
}

export function SidebarChatList(): React.JSX.Element {
  const t = useTranslate()
  const [view] = useSidebarChatPreference('view')
  const [sectionOpen, setSectionOpen] = useSidebarChatPreference('sectionOpen')
  const [periods] = useSidebarChatPreference('periods')
  const [splitByWorktree] = useSidebarChatPreference('splitByWorktree')
  const [fields] = useSidebarChatPreference('rowFields')
  const groupBy = useAppStore((s) => s.groupBy)
  const sortBy = useAppStore((s) => s.sortBy)
  const projectOrder = useAppStore((s) => s.projectOrderBy)
  const singleProjectScope = useAppStore((s) => s.filterRepoIds.length === 1)
  const compact = useAppStore((s) => s.settings?.compactWorktreeCards === true)
  const workspaceStatuses = useAppStore(selectWorkspaceBoardStatuses)
  const { rows, openRowKey } = useSidebarChatRows()
  const projects = useSidebarProjects()
  const marks = useSidebarChatMarks()
  const { collapsed, toggle: toggleGroup, setAll: setAllGroups } = useSidebarGroupCollapse()
  const [expandedGroups, setExpandedGroups] = React.useState<ReadonlySet<string>>(() => new Set())
  const modifierHeld = useCtrlHeld()
  const now = useMinuteClock()
  const listRef = React.useRef<HTMLDivElement>(null)
  const scrollRef = React.useRef<HTMLDivElement>(null)
  const fadeStyle = useListEdgeFade(scrollRef, EDGE_FADE_DEPTH_PX)
  const shownPeriods = React.useMemo(() => new Set(periods), [periods])

  const nodes = React.useMemo(
    () =>
      planSidebarList({
        view,
        rows,
        done: marks.done,
        shownPeriods,
        sectionOpen,
        collapsedGroups: collapsed,
        expandedGroups,
        organize: { groupBy, splitByWorktree, sort: sidebarChatSortOf(sortBy), projectOrder },
        projects,
        workspaceStatuses,
        singleProjectScope,
        fields,
        compact,
        openRowKey,
        now
      }),
    [
      view,
      rows,
      marks.done,
      shownPeriods,
      sectionOpen,
      collapsed,
      expandedGroups,
      groupBy,
      splitByWorktree,
      sortBy,
      projectOrder,
      projects,
      workspaceStatuses,
      singleProjectScope,
      fields,
      compact,
      openRowKey,
      now
    ]
  )
  useCollapseAllShortcut(nodes, collapsed, setAllGroups)
  const visible = React.useMemo(() => visibleChatOrder(nodes), [nodes])
  useSidebarChatReveal(listRef, { view, nodes, openRowKey })
  const jumpNumbers = React.useMemo(
    () => (modifierHeld ? jumpNumbersOf(visible) : NO_JUMP_NUMBERS),
    [modifierHeld, visible]
  )
  React.useEffect(() => {
    publishVisibleChatOrder(visible)
    return () => publishVisibleChatOrder(null)
  }, [visible])
  React.useEffect(() => setSidebarChatHover(null), [view])

  const toggleSection = React.useCallback(
    (id: SidebarSectionId) => setSectionOpen({ ...sectionOpen, [id]: !sectionOpen[id] }),
    [sectionOpen, setSectionOpen]
  )
  const toggleExpanded = React.useCallback(
    (id: string) =>
      setExpandedGroups((current) => {
        const next = new Set(current)
        if (!next.delete(id)) {
          next.add(id)
        }
        return next
      }),
    []
  )
  const projectsById = React.useMemo(
    () => new Map(projects.map((project) => [sidebarProjectId(project.key), project])),
    [projects]
  )
  const context: SidebarListContext = React.useMemo(
    () => ({
      marks,
      openRowKey,
      jumpNumbers,
      projectsById,
      onToggleSection: toggleSection,
      onToggleGroup: toggleGroup,
      onToggleExpanded: toggleExpanded
    }),
    [marks, openRowKey, jumpNumbers, projectsById, toggleSection, toggleGroup, toggleExpanded]
  )
  const lookupHover = useHoverEntries(rows)

  return (
    <div
      ref={listRef}
      data-sidebar-chat-list={view}
      className="flex min-h-0 flex-1 flex-col"
      onMouseOver={(event) => showHoverFor(event.target)}
      onMouseLeave={() => setSidebarChatHover(null)}
      onFocus={(event) => showHoverFor(event.target)}
      onBlur={() => setSidebarChatHover(null)}
    >
      <div
        ref={scrollRef}
        style={fadeStyle}
        className="min-h-0 flex-1 overflow-y-auto px-2 pb-2 [scrollbar-width:none]"
      >
        <div>
          {nodes.length === 0 ? (
            <p className="px-4 py-6 text-center text-[11px] text-foreground-tertiary">
              {t('overrides.sidebarChats.inboxEmpty', 'No chats yet')}
            </p>
          ) : (
            <SidebarListNodes nodes={nodes} context={context} />
          )}
        </div>
      </div>
      <SidebarChatHoverCard lookup={lookupHover} />
    </div>
  )
}
