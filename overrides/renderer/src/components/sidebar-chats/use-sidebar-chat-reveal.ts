import React from 'react'
import { useAppStore } from '@/store'
import { SCROLL_TO_CURRENT_WORKSPACE_REVEAL_REQUEST_EVENT } from '@/lib/workspace/navigation/scroll-to-current-workspace-status'
import { readSidebarRevealTarget } from '@/components/sidebar/sidebar-reveal-target-state'
import {
  ancestorGroupIdsOf,
  type SidebarListNode
} from '@/components/sidebar-chats/sidebar-list-plan'
import {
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
  const latest = React.useRef({ inputs, collapse })
  React.useLayoutEffect(() => {
    latest.current = { inputs, collapse }
  })

  const revealOpenRow = React.useCallback(
    (behavior: ScrollBehavior) => {
      const { inputs: current, collapse: groups } = latest.current
      const ancestors = current.openRowKey
        ? ancestorGroupIdsOf(current.nodes, current.openRowKey)
        : null
      if (!ancestors) {
        return
      }
      const closed = ancestors.filter((id) => groups.collapsed.has(id))
      if (closed.length > 0) {
        groups.setAll(closed, false)
      }
      window.setTimeout(
        () => {
          listRef.current
            ?.querySelector(OPEN_ROW_SELECTOR)
            ?.scrollIntoView({ block: 'nearest', behavior })
        },
        closed.length > 0 ? EXPAND_SETTLE_MS : 0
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
