import { useCallback, useSyncExternalStore } from 'react'
import { readStored, writeStored } from '@/lib/local-preference'
import { useAppStore } from '@/store/index'
import { selectActiveChatThreadPaneKey } from '@/features/thread-workspace/active-chat-thread'
import type { RightSidebarRoute } from '@/store/slices/right-sidebar/right-sidebar-route'
import type { ThreadDiffSelection } from '@/features/thread-workspace/thread-diff-selection'
import {
  NO_THREAD_DOCK_SELECTION,
  parseThreadDockRecord,
  parseThreadDockWidth
} from '@/features/thread-workspace/thread-dock-parse'
import type { ThreadTerminalSelection } from '@/features/thread-workspace/thread-terminal-selection'

export type ThreadDockTab = 'sidebar' | 'subagent' | 'diff' | 'terminal'

export type ThreadDockSelections = Readonly<{
  subagent: Readonly<{ agentId: string }> | null
  diff: ThreadDiffSelection | null
  terminal: ThreadTerminalSelection | null
}>

export type ThreadDockState = ThreadDockFrame &
  Readonly<{
    tab: ThreadDockTab
    selection: ThreadDockSelections
    touchedAt: number
  }>

export type ThreadDockFrame = Readonly<RightSidebarRoute & { open: boolean; width: number }>

export type ThreadDockRecord = Readonly<Record<string, ThreadDockState>>

export type ThreadSubagentSlot = Readonly<{ paneKey: string; element: HTMLElement }>

export const THREAD_DOCK_TOGGLE_ID = 'shell-chat-dock-toggle'

const STORAGE_KEY = 'orca.overrides.threadDock'
const LAST_WIDTH_KEY = 'orca.overrides.threadDock.lastWidth'
export const THREAD_DOCK_DEFAULT_WIDTH = 400
const MAX_STORED_THREADS = 200
let record: ThreadDockRecord | null = null
let subagentSlot: ThreadSubagentSlot | null = null
const openerByPaneKey = new Map<string, WeakRef<HTMLElement>>()
const listeners = new Set<() => void>()

function currentRecord(): ThreadDockRecord {
  record ??= readStored(STORAGE_KEY, parseThreadDockRecord, {})
  return record
}

function publish(): void {
  for (const listener of listeners) {
    listener()
  }
}

export function subscribeThreadDock(listener: () => void): () => void {
  listeners.add(listener)
  return () => {
    listeners.delete(listener)
  }
}

function withinCap(next: Record<string, ThreadDockState>): ThreadDockRecord {
  const keys = Object.keys(next)
  if (keys.length <= MAX_STORED_THREADS) {
    return next
  }
  const kept = keys
    .sort((left, right) => next[right].touchedAt - next[left].touchedAt)
    .slice(0, MAX_STORED_THREADS)
  return Object.fromEntries(kept.map((key) => [key, next[key]]))
}

function commit(next: ThreadDockRecord): void {
  record = next
  writeStored(STORAGE_KEY, next)
  publish()
}

function defaultDock(): ThreadDockState {
  return {
    open: false,
    width: readStored(LAST_WIDTH_KEY, parseThreadDockWidth, THREAD_DOCK_DEFAULT_WIDTH),
    rightSidebarTab: 'explorer',
    rightSidebarExplorerView: 'files',
    tab: 'sidebar',
    selection: NO_THREAD_DOCK_SELECTION,
    touchedAt: 0
  }
}

export function readThreadDock(paneKey: string): ThreadDockState {
  return currentRecord()[paneKey] ?? defaultDock()
}

function sameDock(left: ThreadDockState, right: ThreadDockState): boolean {
  return (
    sameThreadDockFrame(left, right) &&
    left.tab === right.tab &&
    left.selection.subagent?.agentId === right.selection.subagent?.agentId &&
    sameThreadDiffSelection(left.selection.diff, right.selection.diff) &&
    sameThreadTerminalSelection(left.selection.terminal, right.selection.terminal)
  )
}

export function sameThreadDiffSelection(
  left: ThreadDiffSelection | null,
  right: ThreadDiffSelection | null
): boolean {
  return (
    left?.worktreeId === right?.worktreeId &&
    left?.path === right?.path &&
    left?.area === right?.area
  )
}

function sameThreadTerminalSelection(
  left: ThreadTerminalSelection | null,
  right: ThreadTerminalSelection | null
): boolean {
  return left?.worktreeId === right?.worktreeId && left?.tabId === right?.tabId
}

export function sameThreadDockFrame(left: ThreadDockFrame, right: ThreadDockFrame): boolean {
  return (
    left.open === right.open &&
    left.width === right.width &&
    left.rightSidebarTab === right.rightSidebarTab &&
    left.rightSidebarExplorerView === right.rightSidebarExplorerView
  )
}

function updateThreadDock(
  paneKey: string,
  update: (dock: ThreadDockState) => ThreadDockState
): void {
  const current = readThreadDock(paneKey)
  const next = update(current)
  if (sameDock(current, next)) {
    return
  }
  commit(withinCap({ ...currentRecord(), [paneKey]: { ...next, touchedAt: Date.now() } }))
}

export function writeThreadDockFrame(
  paneKey: string,
  frame: ThreadDockFrame,
  sidebarRequested: boolean
): void {
  if (frame.width !== readThreadDock(paneKey).width) {
    writeStored(LAST_WIDTH_KEY, frame.width)
  }
  updateThreadDock(paneKey, (dock) => ({
    ...dock,
    ...frame,
    tab: sidebarRequested ? 'sidebar' : dock.tab
  }))
}

export function setThreadDockTab(paneKey: string, tab: ThreadDockTab): void {
  updateThreadDock(paneKey, (dock) => ({ ...dock, tab }))
}

function isActiveThread(paneKey: string): boolean {
  return selectActiveChatThreadPaneKey(useAppStore.getState()) === paneKey
}

function threadDockOpen(paneKey: string): boolean {
  return isActiveThread(paneKey)
    ? useAppStore.getState().rightSidebarOpen
    : readThreadDock(paneKey).open
}

function setThreadDockOpen(paneKey: string, open: boolean): void {
  if (isActiveThread(paneKey)) {
    useAppStore.getState().setRightSidebarOpen(open)
    return
  }
  updateThreadDock(paneKey, (dock) => ({ ...dock, open }))
}

export function openThreadDock(paneKey: string, tab: ThreadDockTab): void {
  setThreadDockTab(paneKey, tab)
  setThreadDockOpen(paneKey, true)
}

export function closeThreadDock(paneKey: string): void {
  setThreadDockOpen(paneKey, false)
}

export function toggleThreadDockTab(paneKey: string, tab: ThreadDockTab): void {
  if (threadDockOpen(paneKey) && readThreadDock(paneKey).tab === tab) {
    closeThreadDock(paneKey)
    return
  }
  openThreadDock(paneKey, tab)
}

export function selectThreadSubagent(paneKey: string, agentId: string | null): void {
  updateThreadDock(paneKey, (dock) => ({
    ...dock,
    selection: { ...dock.selection, subagent: agentId === null ? null : { agentId } }
  }))
  if (agentId !== null) {
    openThreadDock(paneKey, 'subagent')
  }
}

export function selectThreadDiff(paneKey: string, diff: ThreadDiffSelection | null): void {
  updateThreadDock(paneKey, (dock) => ({ ...dock, selection: { ...dock.selection, diff } }))
  if (diff !== null) {
    openThreadDock(paneKey, 'diff')
  }
}

export function selectThreadTerminal(
  paneKey: string,
  terminal: ThreadTerminalSelection | null
): void {
  updateThreadDock(paneKey, (dock) => ({ ...dock, selection: { ...dock.selection, terminal } }))
}

export function mapThreadDockSelections<K extends 'diff' | 'terminal'>(
  kind: K,
  worktreeId: string,
  follow: (selection: NonNullable<ThreadDockSelections[K]>) => ThreadDockSelections[K]
): void {
  const current = currentRecord()
  let next: Record<string, ThreadDockState> | null = null
  for (const [paneKey, dock] of Object.entries(current)) {
    const selection = dock.selection[kind]
    if (selection === null || selection.worktreeId !== worktreeId) {
      continue
    }
    const followed = follow(selection)
    if (followed !== selection) {
      next ??= { ...current }
      next[paneKey] = { ...dock, selection: { ...dock.selection, [kind]: followed } }
    }
  }
  if (next) {
    commit(next)
  }
}

export function retireThreadDocks(paneKeyPrefix: string): void {
  for (const paneKey of openerByPaneKey.keys()) {
    if (paneKey.startsWith(paneKeyPrefix)) {
      openerByPaneKey.delete(paneKey)
    }
  }
  const current = currentRecord()
  const kept = Object.entries(current).filter(([key]) => !key.startsWith(paneKeyPrefix))
  if (kept.length !== Object.keys(current).length) {
    commit(Object.fromEntries(kept))
  }
}

export function useThreadDock(paneKey: string | null): ThreadDockState | null {
  const read = useCallback(
    () => (paneKey === null ? null : (currentRecord()[paneKey] ?? null)),
    [paneKey]
  )
  return useSyncExternalStore(subscribeThreadDock, read, read)
}

export function publishThreadSubagentSlot(slot: ThreadSubagentSlot | null): void {
  if (subagentSlot?.paneKey === slot?.paneKey && subagentSlot?.element === slot?.element) {
    return
  }
  subagentSlot = slot
  publish()
}

export function noteThreadDockOpener(paneKey: string): void {
  const active = document.activeElement
  if (active instanceof HTMLElement && active !== document.body) {
    openerByPaneKey.set(paneKey, new WeakRef(active))
  }
}

export function returnFocusFromThreadDock(paneKey: string): void {
  const opener = openerByPaneKey.get(paneKey)?.deref()
  openerByPaneKey.delete(paneKey)
  const target =
    opener?.isConnected && opener.closest('[data-shell-right-card]') === null
      ? opener
      : document.getElementById(THREAD_DOCK_TOGGLE_ID)
  target?.focus({ preventScroll: true })
}

function readSubagentSlot(): ThreadSubagentSlot | null {
  return subagentSlot
}

export function useThreadSubagentSlot(): ThreadSubagentSlot | null {
  return useSyncExternalStore(subscribeThreadDock, readSubagentSlot, readSubagentSlot)
}
