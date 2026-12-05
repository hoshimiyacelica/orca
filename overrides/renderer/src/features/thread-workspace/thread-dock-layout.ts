import { createContext, useContext } from 'react'

export const THREAD_DOCK_OVERLAY_BELOW_PX = 1080
export const THREAD_DOCK_MIN_WIDTH = 320
export const THREAD_CONVERSATION_MIN_WIDTH = 480
export const THREAD_DOCK_GAP = 12
const OVERLAY_EDGE_ROOM = 48

export type ThreadDockPlacement = Readonly<{
  kind: 'split' | 'overlay'
  minWidth: number
  maxWidth: number
}>

export function placeThreadDock(input: {
  windowWidth: number
  rowWidth: number
}): ThreadDockPlacement {
  const splitMax = input.rowWidth - THREAD_DOCK_GAP - THREAD_CONVERSATION_MIN_WIDTH
  if (input.windowWidth >= THREAD_DOCK_OVERLAY_BELOW_PX && splitMax >= THREAD_DOCK_MIN_WIDTH) {
    return { kind: 'split', minWidth: THREAD_DOCK_MIN_WIDTH, maxWidth: splitMax }
  }
  const overlayMax = Math.max(
    Math.min(THREAD_DOCK_MIN_WIDTH, input.rowWidth),
    input.rowWidth - OVERLAY_EDGE_ROOM
  )
  return {
    kind: 'overlay',
    minWidth: Math.min(THREAD_DOCK_MIN_WIDTH, overlayMax),
    maxWidth: overlayMax
  }
}

export function clampThreadDockWidth(width: number, placement: ThreadDockPlacement): number {
  return Math.min(placement.maxWidth, Math.max(placement.minWidth, width))
}

export type ThreadDockContextValue = Readonly<{
  paneKey: string
  placement: ThreadDockPlacement
}>

const ThreadDockContext = createContext<ThreadDockContextValue | null>(null)

export const ThreadDockProvider = ThreadDockContext.Provider

export function useThreadDockContext(): ThreadDockContextValue | null {
  return useContext(ThreadDockContext)
}
