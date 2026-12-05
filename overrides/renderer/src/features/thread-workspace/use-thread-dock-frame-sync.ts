import { useEffect } from 'react'
import { readStored, writeStored } from '@/lib/local-preference'
import { useAppStore } from '@/store/index'
import type { AppState } from '@/store/types'
import { selectActiveChatThreadPaneKey } from '@/features/thread-workspace/active-chat-thread'
import {
  parseThreadDockFrame,
  readThreadDock,
  sameThreadDockFrame,
  writeThreadDockFrame,
  type ThreadDockFrame
} from '@/features/thread-workspace/thread-dock-store'

const WORKSPACE_FRAME_KEY = 'orca.overrides.threadDock.workspaceFrame'

function frameOf(state: AppState): ThreadDockFrame {
  return {
    open: state.rightSidebarOpen,
    width: state.rightSidebarWidth,
    rightSidebarTab: state.rightSidebarTab,
    rightSidebarExplorerView: state.rightSidebarExplorerView
  }
}

function applyFrame(frame: ThreadDockFrame): void {
  const state = useAppStore.getState()
  if (!sameThreadDockFrame(frame, frameOf(state))) {
    const routeChanged =
      frame.rightSidebarTab !== state.rightSidebarTab ||
      frame.rightSidebarExplorerView !== state.rightSidebarExplorerView
    useAppStore.setState({
      rightSidebarOpen: frame.open,
      rightSidebarWidth: frame.width,
      rightSidebarTab: frame.rightSidebarTab,
      rightSidebarExplorerView: frame.rightSidebarExplorerView,
      rightSidebarRouteRequestId: state.rightSidebarRouteRequestId + Number(routeChanged),
      rightSidebarRouteFocusesVaultSearch: false
    })
  }
}

export function useThreadDockFrameSync(): void {
  useEffect(() => {
    let workspaceFrame =
      readStored(WORKSPACE_FRAME_KEY, parseThreadDockFrame, null) ?? frameOf(useAppStore.getState())
    let restoring = false
    const applyContext = (paneKey: string | null): void => {
      restoring = true
      try {
        applyFrame(paneKey === null ? workspaceFrame : readThreadDock(paneKey))
      } finally {
        restoring = false
      }
    }
    const initialPaneKey = selectActiveChatThreadPaneKey(useAppStore.getState())
    if (initialPaneKey !== null) {
      writeStored(WORKSPACE_FRAME_KEY, workspaceFrame)
    }
    applyContext(initialPaneKey)
    return useAppStore.subscribe((state, previous) => {
      if (restoring) {
        return
      }
      const paneKey = selectActiveChatThreadPaneKey(state)
      const previousPaneKey = selectActiveChatThreadPaneKey(previous)
      const sidebarRequested =
        state.rightSidebarRouteRequestId !== previous.rightSidebarRouteRequestId
      if (paneKey !== previousPaneKey) {
        if (previousPaneKey === null) {
          workspaceFrame = frameOf(previous)
          writeStored(WORKSPACE_FRAME_KEY, workspaceFrame)
        }
        if (sidebarRequested) {
          if (paneKey === null) {
            workspaceFrame = frameOf(state)
            writeStored(WORKSPACE_FRAME_KEY, workspaceFrame)
          } else {
            const { width } = readThreadDock(paneKey)
            writeThreadDockFrame(paneKey, { ...frameOf(state), width }, true)
          }
        }
        applyContext(paneKey)
        return
      }
      const frame = frameOf(state)
      if (!sidebarRequested && sameThreadDockFrame(frame, frameOf(previous))) {
        return
      }
      if (paneKey === null) {
        workspaceFrame = frame
        writeStored(WORKSPACE_FRAME_KEY, frame)
        return
      }
      writeThreadDockFrame(paneKey, frame, sidebarRequested)
    })
  }, [])
}
