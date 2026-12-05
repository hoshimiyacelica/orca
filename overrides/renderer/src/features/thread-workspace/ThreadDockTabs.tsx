import type { ActiveRightSidebarTab } from '@shared/ui-chrome/ui-chrome-types'
import { isEditableTarget } from '@/lib/text-input/focus/editable-target'
import { closeNativeChatSubagentOnEscape } from '@/components/native-chat/subagents/native-chat-open-subagent'
import {
  closeThreadDock,
  readThreadDock,
  returnFocusFromThreadDock,
  type ThreadDockTab
} from '@/features/thread-workspace/thread-dock-store'
import {
  THREAD_SUBAGENT_TAB_ID,
  ThreadSubagentPanel,
  ThreadSubagentTab
} from '@/features/thread-workspace/ThreadSubagentPanel'
import {
  leaveShownThreadDiffPreview,
  THREAD_DIFF_TAB_ID,
  ThreadDiffPanel,
  ThreadDiffTab
} from '@/features/thread-workspace/ThreadDiffPanel'
import { THREAD_DIFF_PREVIEW_SELECTOR } from '@/features/thread-workspace/thread-diff-selection'
import {
  leaveShownThreadTerminal,
  THREAD_TERMINAL_TAB_ID,
  ThreadTerminalPanel,
  ThreadTerminalTab
} from '@/features/thread-workspace/ThreadTerminalPanel'

export type ThreadDockOwnTab = Exclude<ThreadDockTab, 'sidebar'>

const ACTIVITY_TAB_IDS: Record<ThreadDockOwnTab, ActiveRightSidebarTab> = {
  diff: THREAD_DIFF_TAB_ID,
  subagent: THREAD_SUBAGENT_TAB_ID,
  terminal: THREAD_TERMINAL_TAB_ID
}

export function threadDockOwnTab(tab: ThreadDockTab | undefined): ThreadDockOwnTab | null {
  return tab === undefined || tab === 'sidebar' ? null : tab
}

export function threadDockActivityTabId(tab: ThreadDockOwnTab): ActiveRightSidebarTab {
  return ACTIVITY_TAB_IDS[tab]
}

export function ThreadDockTabs({
  paneKey,
  tab
}: {
  paneKey: string
  tab: ThreadDockOwnTab | null
}): React.JSX.Element {
  return (
    <>
      <ThreadTerminalTab paneKey={paneKey} active={tab === 'terminal'} />
      <ThreadDiffTab paneKey={paneKey} active={tab === 'diff'} />
      <ThreadSubagentTab paneKey={paneKey} active={tab === 'subagent'} />
    </>
  )
}

export function ThreadDockBody({
  paneKey,
  tab
}: {
  paneKey: string
  tab: ThreadDockOwnTab
}): React.JSX.Element {
  switch (tab) {
    case 'diff':
      return <ThreadDiffPanel paneKey={paneKey} />
    case 'terminal':
      return <ThreadTerminalPanel paneKey={paneKey} />
    case 'subagent':
      return <ThreadSubagentPanel paneKey={paneKey} />
  }
}

function escapeOwnedByDock(target: Element): boolean {
  return (
    (!isEditableTarget(target) || target.closest(THREAD_DIFF_PREVIEW_SELECTOR) !== null) &&
    target.closest('[role="menu"], [role="listbox"], [role="dialog"]') === null
  )
}

export function handleThreadDockEscape(event: React.KeyboardEvent, paneKey: string): void {
  const target = event.target
  if (
    event.key !== 'Escape' ||
    event.defaultPrevented ||
    !(target instanceof Element) ||
    !event.currentTarget.contains(target) ||
    !escapeOwnedByDock(target)
  ) {
    return
  }
  const dock = readThreadDock(paneKey)
  if (dock.tab === 'sidebar') {
    return
  }
  if (dock.tab === 'subagent' && dock.selection.subagent) {
    closeNativeChatSubagentOnEscape(event, paneKey)
    return
  }
  event.preventDefault()
  if (dock.tab === 'diff' && leaveShownThreadDiffPreview(paneKey)) {
    return
  }
  if (dock.tab === 'terminal' && leaveShownThreadTerminal(paneKey)) {
    return
  }
  closeThreadDock(paneKey)
  returnFocusFromThreadDock(paneKey)
}
