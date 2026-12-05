import { useMemo } from 'react'
import { useAppStore } from '@/store/index'
import { isWebClientLocation } from '@/app-shell/platform/web-client-location'
import { runtimeEnvironmentIdOrLocalUnlessTwin } from '@/lib/workspace/ownership/worktree-runtime-owner'
import { resolveWorktreeOperationRouteResult } from '@/lib/workspace/ownership/worktree-operation-route'
import { parseWorkspaceKey } from '@shared/workspace/identity/workspace-scope'
import { collectLeafIds } from '@shared/workspace-layout/terminal-topology/terminal-pane-layout-tree'
import { isTerminalLeafId, makePaneKey } from '@shared/workspace-layout/stable-pane-id'
import type {
  TerminalLayoutSnapshot,
  TerminalTab
} from '@shared/workspace-layout/terminal-tab-types'

export type ThreadTerminalSelection = Readonly<{ worktreeId: string; tabId: string }>

export type ThreadTerminalRow = Readonly<{
  worktreeId: string
  tab: TerminalTab
  leafPaneKey: string | null
}>

const NO_TABS: readonly TerminalTab[] = []

export function sameThreadTerminalSelection(
  left: ThreadTerminalSelection | null,
  right: ThreadTerminalSelection | null
): boolean {
  return left?.worktreeId === right?.worktreeId && left?.tabId === right?.tabId
}

function shownLeafPaneKey(
  tabId: string,
  layout: TerminalLayoutSnapshot | undefined
): string | null {
  const leafIds = collectLeafIds(layout?.root)
  const leafId =
    layout?.activeLeafId && leafIds.includes(layout.activeLeafId) ? layout.activeLeafId : leafIds[0]
  return leafId && isTerminalLeafId(leafId) ? makePaneKey(tabId, leafId) : null
}

export function useThreadTerminalRows(worktreeId: string | null): readonly ThreadTerminalRow[] {
  const tabs = useAppStore((state) =>
    worktreeId === null ? NO_TABS : (state.tabsByWorktree[worktreeId] ?? NO_TABS)
  )
  const layouts = useAppStore((state) => state.terminalLayoutsByTabId)
  return useMemo(
    () =>
      worktreeId === null
        ? []
        : tabs
            .filter((tab) => tab.viewMode !== 'chat')
            .map((tab) => ({
              worktreeId,
              tab,
              leafPaneKey: shownLeafPaneKey(tab.id, layouts[tab.id])
            })),
    [worktreeId, tabs, layouts]
  )
}

export async function createThreadTerminal(worktreeId: string): Promise<string | null> {
  const state = useAppStore.getState()
  const route =
    parseWorkspaceKey(worktreeId)?.type === 'folder'
      ? null
      : resolveWorktreeOperationRouteResult(state, worktreeId)
  if (route && route.kind !== 'resolved') {
    return null
  }
  const runtimeEnvironmentId = route
    ? route.route.runtimeEnvironmentId
    : runtimeEnvironmentIdOrLocalUnlessTwin(state, worktreeId)
  if (runtimeEnvironmentId) {
    const { createWebRuntimeSessionTerminal } =
      await import('@/runtime/hosted-terminals/creation/web-runtime-terminal-creation')
    const outcome = await createWebRuntimeSessionTerminal(
      {
        worktreeId,
        environmentId: runtimeEnvironmentId,
        activate: false,
        selectWorktree: false
      },
      { userAct: true }
    )
    return outcome.status === 'created' ? (outcome.mirroredTabId ?? null) : null
  }
  if (isWebClientLocation()) {
    return null
  }
  return state.createTab(worktreeId, undefined, undefined, { activate: false }).id
}
