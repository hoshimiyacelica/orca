import TerminalPane from '@/components/terminal-pane/TerminalPane'
import { TerminalRestoringPlaceholder } from '@/components/terminal-pane/mounting/TerminalRestoringPlaceholder'
import { RelocatableTerminalMount } from '@/components/terminal-pane/mounting/RelocatableTerminalMount'
import { findActivityTerminalPortal } from '@/components/activity/terminal-portal/activity-terminal-portal'
import { shouldMountBackgroundWorktreeTab } from '@/components/terminal/workspace-mounting/background-terminal-worktree-mount'
import type { TerminalController } from '@/components/terminal/workbench/use-terminal-controller'

export function TerminalLegacyTerminalPanes({
  controller
}: {
  controller: TerminalController
}): React.JSX.Element {
  const {
    activeTabId,
    activeTabType,
    activeView,
    activityTerminalPortals,
    backgroundMountTabIdsByWorktreeRef,
    effectiveParkedTerminalWorktreeIds,
    evictionExemptTerminalTabIds,
    handleCloseTab,
    handlePtyExit,
    measurableBackgroundWorktreeIdsRef,
    mountedWorktreeIdsRef,
    renderedActiveWorktreeId,
    tabsByWorktree,
    worktreeBrowserTabs,
    worktreeFiles,
    workspaceSurfaces
  } = controller
  return (
    <div
      className={`relative flex-1 min-h-0 overflow-hidden ${
        (activeTabType === 'editor' && worktreeFiles.length > 0) ||
        (activeTabType === 'browser' && worktreeBrowserTabs.length > 0) ||
        activeTabType === 'simulator'
          ? 'hidden'
          : ''
      }`}
    >
      {workspaceSurfaces
        .filter((workspace) => mountedWorktreeIdsRef.current.has(workspace.id))
        .map((workspace) => {
          const isVisible = activeView === 'terminal' && workspace.id === renderedActiveWorktreeId
          const shouldMeasureHiddenWorktree =
            !isVisible && measurableBackgroundWorktreeIdsRef.current.has(workspace.id)
          const shouldColdParkTerminalPanes =
            !isVisible &&
            !shouldMeasureHiddenWorktree &&
            effectiveParkedTerminalWorktreeIds.has(workspace.id)
          return (
            <div
              key={workspace.id}
              className={
                isVisible
                  ? 'absolute inset-0'
                  : shouldMeasureHiddenWorktree
                    ? 'absolute inset-0 opacity-0 pointer-events-none'
                    : 'absolute inset-0 hidden'
              }
              aria-hidden={!isVisible}
            >
              {(tabsByWorktree[workspace.id] ?? []).map((tab) => {
                const isActiveTerminalTab =
                  isVisible && tab.id === activeTabId && activeTabType === 'terminal'
                if (
                  !shouldMountBackgroundWorktreeTab(
                    backgroundMountTabIdsByWorktreeRef.current.get(workspace.id) ?? null,
                    tab.id
                  )
                ) {
                  return isActiveTerminalTab ? <TerminalRestoringPlaceholder key={tab.id} /> : null
                }
                const activityTerminalPortal = findActivityTerminalPortal(activityTerminalPortals, {
                  worktreeId: workspace.id,
                  tabId: tab.id
                })
                const isActivityPortalTab = activityTerminalPortal !== null
                if (
                  shouldColdParkTerminalPanes &&
                  !isActivityPortalTab &&
                  !evictionExemptTerminalTabIds.has(tab.id)
                ) {
                  return null
                }
                return (
                  <RelocatableTerminalMount
                    key={tab.id}
                    tabId={tab.id}
                    target={activityTerminalPortal?.target ?? null}
                    homeClassName={
                      isActiveTerminalTab
                        ? 'absolute inset-0'
                        : 'pointer-events-none absolute inset-0'
                    }
                  >
                    <TerminalPane
                      key={`${tab.id}-${tab.generation ?? 0}`}
                      tabId={tab.id}
                      worktreeId={workspace.id}
                      cwd={tab.startupCwd ?? workspace.path}
                      isActive={isActiveTerminalTab || activityTerminalPortal?.active === true}
                      isVisible={isActiveTerminalTab || isActivityPortalTab}
                      isWorktreeActive={isVisible || isActivityPortalTab}
                      isolatedPaneKey={activityTerminalPortal?.paneKey ?? null}
                      onPtyExit={(ptyId, exitCode) => handlePtyExit(tab.id, ptyId, exitCode)}
                      onCloseTab={(reason) => handleCloseTab(tab.id, reason)}
                    />
                  </RelocatableTerminalMount>
                )
              })}
            </div>
          )
        })}
    </div>
  )
}
