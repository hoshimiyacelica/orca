import { useMemo } from 'react'
import { useShallow } from 'zustand/react/shallow'
import { useAppStore } from '@/store/index'
import type { AppState } from '@/store/types'
import { isWebClientLocation } from '@/app-shell/platform/web-client-location'
import { runtimeEnvironmentIdOrLocalUnlessTwin } from '@/lib/workspace/ownership/worktree-runtime-owner'
import { resolveWorktreeOperationRouteResult } from '@/lib/workspace/ownership/worktree-operation-route'
import { resolveTerminalLayoutActiveLeafId } from '@/components/terminal-pane/layout/ownership/terminal-layout-active-leaf'
import { parseWorkspaceKey } from '@shared/workspace/identity/workspace-scope'
import { isTerminalLeafId, makePaneKey } from '@shared/workspace-layout/stable-pane-id'
import type {
  TerminalLayoutSnapshot,
  TerminalTab
} from '@shared/workspace-layout/terminal-tab-types'

export type ThreadTerminalRow = Readonly<{
  worktreeId: string
  tab: TerminalTab
  leafId: string | null
  leafPaneKey: string | null
}>

const NO_TABS: readonly TerminalTab[] = []

function shownLeafId(layout: TerminalLayoutSnapshot | undefined): string | null {
  const leafId = layout
    ? resolveTerminalLayoutActiveLeafId({
        root: layout.root,
        activeLeafId: layout.activeLeafId,
        ptyIdsByLeafId: layout.ptyIdsByLeafId
      })
    : null
  return leafId && isTerminalLeafId(leafId) ? leafId : null
}

function terminalTabsOf(state: AppState, worktreeId: string | null): readonly TerminalTab[] {
  return worktreeId === null ? NO_TABS : (state.tabsByWorktree[worktreeId] ?? NO_TABS)
}

function isListedTerminal(tab: TerminalTab): boolean {
  return tab.viewMode !== 'chat'
}

export function useThreadTerminalRows(worktreeId: string | null): readonly ThreadTerminalRow[] {
  const tabs = useAppStore((state) => terminalTabsOf(state, worktreeId))
  const leafIds = useAppStore(
    useShallow((state) =>
      terminalTabsOf(state, worktreeId)
        .filter(isListedTerminal)
        .map((tab) => shownLeafId(state.terminalLayoutsByTabId[tab.id]))
    )
  )
  return useMemo(
    () =>
      worktreeId === null
        ? []
        : tabs.filter(isListedTerminal).map((tab, index) => {
            const leafId = leafIds[index] ?? null
            return {
              worktreeId,
              tab,
              leafId,
              leafPaneKey: leafId === null ? null : makePaneKey(tab.id, leafId)
            }
          }),
    [worktreeId, tabs, leafIds]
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
