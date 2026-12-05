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
  leaveThreadDiffPreview,
  THREAD_DIFF_TAB_ID,
  ThreadDiffPanel,
  ThreadDiffTab
} from '@/features/thread-workspace/ThreadDiffPanel'
import {
  threadDiffEntryKey,
  threadDiffPreviewShown
} from '@/features/thread-workspace/use-thread-diff-source'

export type ThreadDockOwnTab = Exclude<ThreadDockTab, 'sidebar'>

const ACTIVITY_TAB_IDS: Record<ThreadDockOwnTab, ActiveRightSidebarTab> = {
  diff: THREAD_DIFF_TAB_ID,
  subagent: THREAD_SUBAGENT_TAB_ID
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
  return tab === 'diff' ? (
    <ThreadDiffPanel paneKey={paneKey} />
  ) : (
    <ThreadSubagentPanel paneKey={paneKey} />
  )
}

export function handleThreadDockEscape(event: React.KeyboardEvent, paneKey: string): void {
  const target = event.target
  if (
    event.key !== 'Escape' ||
    event.defaultPrevented ||
    !(target instanceof Element) ||
    !event.currentTarget.contains(target) ||
    isEditableTarget(target) ||
    target.closest('[role="menu"], [role="listbox"], [role="dialog"]')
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
  if (dock.tab === 'diff' && dock.selection.diff && threadDiffPreviewShown(dock.selection.diff)) {
    leaveThreadDiffPreview(paneKey, threadDiffEntryKey(dock.selection.diff))
    return
  }
  closeThreadDock(paneKey)
  returnFocusFromThreadDock(paneKey)
}
