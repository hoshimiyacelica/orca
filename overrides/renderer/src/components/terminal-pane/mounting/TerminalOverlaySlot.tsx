import { memo, useState } from 'react'
import { useAppStore } from '@/store/index'
import { isProvenProcessExit } from '@shared/terminal/pty/lifecycle/terminal-exit-cause'
import { RetainedPaneHost } from '@/components/tab-group/retained-pane/RetainedPaneHost'
import type { ActivityTerminalPortalTarget } from '@/components/activity/terminal-portal/activity-terminal-portal'
import TerminalPane from '@/components/terminal-pane/TerminalPane'
import type { HiddenTerminalPrewarm } from '@/components/terminal-pane/controller/terminal-pane-types'
import { closeTerminalTab } from '@/components/terminal/tab-lifecycle/terminal-tab-actions'
import { shouldDeferParkedPtyExitTabClose } from '@/components/terminal-pane/parking/output-watchers/terminal-parked-tab-watchers'
import { RelocatableTerminalMount } from '@/components/terminal-pane/mounting/RelocatableTerminalMount'

type TerminalOverlaySlotProps = {
  terminalTabId: string
  terminalGeneration: number | undefined
  worktreeId: string
  worktreePath: string
  startupCwd: string | undefined
  groupId: string | undefined
  isWorktreeActive: boolean
  isVisible: boolean
  isActive: boolean
  hiddenPrewarm?: HiddenTerminalPrewarm | null
  unfocusedSplitGroup?: boolean
  activityTerminalPortal: ActivityTerminalPortalTarget | null
  onFocusOwningGroup: ((groupId: string) => void) | undefined
  consumeSuppressedPtyExit: (ptyId: string) => boolean
  captureEmptiedReaction: () => () => void
}

export const TerminalOverlaySlot = memo(function TerminalOverlaySlot({
  terminalTabId,
  terminalGeneration,
  worktreeId,
  worktreePath,
  startupCwd,
  groupId,
  isWorktreeActive,
  isVisible,
  isActive,
  hiddenPrewarm = null,
  unfocusedSplitGroup = false,
  activityTerminalPortal,
  onFocusOwningGroup,
  consumeSuppressedPtyExit,
  captureEmptiedReaction
}: TerminalOverlaySlotProps): React.JSX.Element {
  const [shouldMeasureHiddenStartup, setShouldMeasureHiddenStartup] = useState(
    () => useAppStore.getState().pendingStartupByTabId[terminalTabId] !== undefined
  )
  if (isVisible && shouldMeasureHiddenStartup) {
    setShouldMeasureHiddenStartup(false)
  }

  const portaled = activityTerminalPortal !== null
  const prewarm = isVisible || portaled ? null : hiddenPrewarm
  const terminalPane = (
    <TerminalPane
      key={`${terminalTabId}-${terminalGeneration ?? 0}`}
      tabId={terminalTabId}
      worktreeId={worktreeId}
      cwd={startupCwd ?? worktreePath}
      isActive={isActive || activityTerminalPortal?.active === true}
      isVisible={isVisible || portaled}
      isWorktreeActive={isWorktreeActive || portaled}
      isolatedPaneKey={activityTerminalPortal?.paneKey ?? null}
      measureWhileHidden={prewarm !== null}
      warmRendererWhileHidden={prewarm === 'warm'}
      onPtyExit={(ptyId, exitCode) => {
        if (consumeSuppressedPtyExit(ptyId)) {
          return
        }
        if (exitCode !== undefined && !isProvenProcessExit(exitCode)) {
          useAppStore.getState().markUnverifiedPtyLoss(terminalTabId)
          return
        }
        if (shouldDeferParkedPtyExitTabClose(terminalTabId, ptyId)) {
          return
        }
        closeTerminalTab(terminalTabId, {
          reason: 'pty-exit',
          lifecyclePtyId: ptyId,
          onClosed: captureEmptiedReaction()
        })
      }}
      onCloseTab={(reason) => {
        closeTerminalTab(terminalTabId, { reason, onClosed: captureEmptiedReaction() })
      }}
    />
  )

  return (
    <RetainedPaneHost
      worktreeId={worktreeId}
      groupId={groupId}
      isVisible={isVisible}
      measureWhileHidden={shouldMeasureHiddenStartup || prewarm !== null}
      fitTerminal
      unfocusedSplitGroup={unfocusedSplitGroup}
      data-terminal-overlay-tab-id={terminalTabId}
      onFocusOwningGroup={portaled ? undefined : onFocusOwningGroup}
    >
      <RelocatableTerminalMount
        tabId={terminalTabId}
        target={activityTerminalPortal?.target ?? null}
        homeClassName="relative min-h-0 min-w-0 flex-1"
      >
        {terminalPane}
      </RelocatableTerminalMount>
    </RetainedPaneHost>
  )
})
