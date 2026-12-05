import { useLayoutEffect, useMemo, useSyncExternalStore } from 'react'
import {
  setActivityTerminalPortals,
  type ActivityTerminalPortalTarget
} from '@/components/activity/terminal-portal/activity-terminal-portal'
import type { ThreadTerminalRow } from '@/features/thread-workspace/thread-terminal-source'

const THREAD_TERMINAL_SLOT_ID = 'thread-dock'

let portalShown = false
const listeners = new Set<() => void>()

function setPortalShown(shown: boolean): void {
  if (portalShown === shown) {
    return
  }
  portalShown = shown
  for (const listener of listeners) {
    listener()
  }
}

function subscribePortalShown(listener: () => void): () => void {
  listeners.add(listener)
  return () => {
    listeners.delete(listener)
  }
}

function readPortalShown(): boolean {
  return portalShown
}

export function useThreadTerminalPortalShown(): boolean {
  return useSyncExternalStore(subscribePortalShown, readPortalShown, readPortalShown)
}

export function useThreadTerminalPortal(
  target: HTMLElement | null,
  row: ThreadTerminalRow,
  active: boolean
): void {
  const leafPaneKey = row.leafPaneKey
  const descriptor = useMemo<ActivityTerminalPortalTarget | null>(
    () =>
      target && leafPaneKey
        ? {
            slotId: THREAD_TERMINAL_SLOT_ID,
            requestToken: `${THREAD_TERMINAL_SLOT_ID}:${leafPaneKey}`,
            target,
            worktreeId: row.worktreeId,
            tabId: row.tab.id,
            paneKey: leafPaneKey,
            active
          }
        : null,
    [target, leafPaneKey, row.worktreeId, row.tab.id, active]
  )
  useLayoutEffect(() => {
    if (descriptor) {
      setPortalShown(true)
      setActivityTerminalPortals([descriptor])
    }
  }, [descriptor])
  useLayoutEffect(
    () => () => {
      setActivityTerminalPortals([])
      setPortalShown(false)
    },
    []
  )
}
