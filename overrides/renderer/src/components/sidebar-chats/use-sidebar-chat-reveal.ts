import React from 'react'
import { useAppStore } from '@/store'
import { SCROLL_TO_CURRENT_WORKSPACE_REVEAL_REQUEST_EVENT } from '@/lib/workspace/navigation/scroll-to-current-workspace-status'
import { readSidebarRevealTarget } from '@/components/sidebar/sidebar-reveal-target-state'
import { ancestorsOf, type SidebarListNode } from '@/components/sidebar-chats/sidebar-list-plan'
import {
  useSidebarChatPreference,
  useSidebarGroupCollapse,
  type SidebarChatView
} from '@/components/sidebar-chats/sidebar-chats-view-state'

const EXPAND_SETTLE_MS = 160
const OPEN_ROW_SELECTOR = '[data-sidebar-chat-row][aria-current="page"]'

type RevealInputs = Readonly<{
  view: SidebarChatView
  nodes: readonly SidebarListNode[]
  openRowKey: string | null
}>

export function useSidebarChatReveal(
  listRef: React.RefObject<HTMLDivElement | null>,
  inputs: RevealInputs
): void {
  const collapse = useSidebarGroupCollapse()
  const [sectionOpen, setSectionOpen] = useSidebarChatPreference('sectionOpen')
  const latest = React.useRef({ inputs, collapse, sectionOpen, setSectionOpen })
  React.useLayoutEffect(() => {
    latest.current = { inputs, collapse, sectionOpen, setSectionOpen }
  })

  const revealOpenRow = React.useCallback(
    (behavior: ScrollBehavior) => {
      const { inputs: current, collapse: groups } = latest.current
      const ancestors = current.openRowKey ? ancestorsOf(current.nodes, current.openRowKey) : null
      if (!ancestors) {
        return
      }
      const closedGroups = ancestors.groupIds.filter((id) => groups.collapsed.has(id))
      if (closedGroups.length > 0) {
        groups.setAll(closedGroups, false)
      }
      const closedSections = ancestors.sectionIds.filter((id) => !latest.current.sectionOpen[id])
      if (closedSections.length > 0) {
        latest.current.setSectionOpen({
          ...latest.current.sectionOpen,
          ...Object.fromEntries(closedSections.map((id) => [id, true]))
        })
      }
      const expanded = closedGroups.length > 0 || closedSections.length > 0
      window.setTimeout(
        () => {
          listRef.current
            ?.querySelector(OPEN_ROW_SELECTOR)
            ?.scrollIntoView({ block: 'nearest', behavior })
        },
        expanded ? EXPAND_SETTLE_MS : 0
      )
    },
    [listRef]
  )

  const pendingWorktree = useAppStore((s) => s.pendingRevealWorktree)
  const pendingRow = useAppStore((s) => s.pendingRevealSidebarRow)
  React.useEffect(() => {
    if (pendingWorktree) {
      useAppStore.getState().clearPendingRevealWorktreeId(pendingWorktree)
      revealOpenRow(pendingWorktree.behavior)
    }
  }, [pendingWorktree, revealOpenRow])
  React.useEffect(() => {
    if (pendingRow) {
      useAppStore.getState().clearPendingRevealSidebarRow(pendingRow)
      revealOpenRow(pendingRow.behavior)
    }
  }, [pendingRow, revealOpenRow])

  React.useEffect(() => {
    const onRequest = (): void => {
      if (readSidebarRevealTarget().section === 'projects') {
        revealOpenRow('smooth')
      }
    }
    window.addEventListener(SCROLL_TO_CURRENT_WORKSPACE_REVEAL_REQUEST_EVENT, onRequest)
    return () => {
      window.removeEventListener(SCROLL_TO_CURRENT_WORKSPACE_REVEAL_REQUEST_EVENT, onRequest)
    }
  }, [revealOpenRow])
}
