import { normalizeRightSidebarRoute } from '@/store/slices/right-sidebar/right-sidebar-route'
import { chatPaneKeySessionId } from '@shared/agent-session/view/chat-pane-address'
import type { GitStagingArea } from '@shared/git/status/git-status-types'
import type { ThreadDiffSelection } from '@/features/thread-workspace/thread-diff-selection'
import type { ThreadTerminalSelection } from '@/features/thread-workspace/thread-terminal-selection'
import type {
  ThreadDockFrame,
  ThreadDockRecord,
  ThreadDockSelections,
  ThreadDockState,
  ThreadDockTab
} from '@/features/thread-workspace/thread-dock-store'

export const NO_THREAD_DOCK_SELECTION: ThreadDockSelections = {
  subagent: null,
  diff: null,
  terminal: null
}

const STAGING_AREAS: readonly GitStagingArea[] = ['staged', 'unstaged', 'untracked']

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

function parseTab(raw: unknown): ThreadDockTab {
  return raw === 'subagent' || raw === 'diff' || raw === 'terminal' ? raw : 'sidebar'
}

function parseDiffSelection(raw: unknown): ThreadDiffSelection | null {
  if (!isRecord(raw) || typeof raw.path !== 'string' || typeof raw.worktreeId !== 'string') {
    return null
  }
  const area = STAGING_AREAS.find((candidate) => candidate === raw.area)
  return area ? { worktreeId: raw.worktreeId, path: raw.path, area } : null
}

function parseTerminalSelection(raw: unknown): ThreadTerminalSelection | null {
  return isRecord(raw) && typeof raw.worktreeId === 'string' && typeof raw.tabId === 'string'
    ? { worktreeId: raw.worktreeId, tabId: raw.tabId }
    : null
}

function parseSelection(raw: unknown): ThreadDockSelections {
  if (!isRecord(raw)) {
    return NO_THREAD_DOCK_SELECTION
  }
  return {
    subagent:
      isRecord(raw.subagent) && typeof raw.subagent.agentId === 'string'
        ? { agentId: raw.subagent.agentId }
        : null,
    diff: parseDiffSelection(raw.diff),
    terminal: parseTerminalSelection(raw.terminal)
  }
}

export function parseThreadDockFrame(raw: unknown): ThreadDockFrame | null {
  if (!isRecord(raw) || typeof raw.width !== 'number' || !Number.isFinite(raw.width)) {
    return null
  }
  const route = normalizeRightSidebarRoute(raw.rightSidebarTab)
  return {
    open: raw.open === true,
    width: raw.width,
    ...route,
    rightSidebarExplorerView:
      route.rightSidebarTab === 'explorer' && raw.rightSidebarExplorerView === 'search'
        ? 'search'
        : route.rightSidebarExplorerView
  }
}

function parseDock(raw: unknown): ThreadDockState | null {
  if (!isRecord(raw)) {
    return null
  }
  const frame = parseThreadDockFrame(raw)
  if (!frame) {
    return null
  }
  return {
    ...frame,
    tab: parseTab(raw.tab),
    selection: parseSelection(raw.selection),
    touchedAt: typeof raw.touchedAt === 'number' ? raw.touchedAt : 0
  }
}

export function parseThreadDockRecord(raw: unknown): ThreadDockRecord | null {
  if (!isRecord(raw)) {
    return null
  }
  const record: Record<string, ThreadDockState> = {}
  for (const [key, value] of Object.entries(raw)) {
    const dock = parseDock(value)
    if (dock && chatPaneKeySessionId(key) !== null) {
      record[key] = dock
    }
  }
  return record
}

export function parseThreadDockWidth(raw: unknown): number | null {
  return typeof raw === 'number' && Number.isFinite(raw) ? raw : null
}
