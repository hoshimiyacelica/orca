import { useCallback, useSyncExternalStore } from 'react'
import { readStored, writeStored } from '@/lib/local-preference'
import { useAppStore } from '@/store/index'
import { selectActiveChatThreadPaneKey } from '@/features/thread-workspace/active-chat-thread'
import {
  normalizeRightSidebarRoute,
  type RightSidebarRoute
} from '@/store/slices/right-sidebar/right-sidebar-route'
import { chatPaneKeySessionId } from '@shared/agent-session/view/chat-pane-address'
import type { GitStagingArea } from '@shared/git/status/git-status-types'

export type ThreadDockTab = 'sidebar' | 'subagent' | 'diff'

export type ThreadDiffSelection = Readonly<{ path: string; area: GitStagingArea }>

export type ThreadDockSelections = Readonly<{
  subagent: Readonly<{ agentId: string }> | null
  diff: ThreadDiffSelection | null
}>

export type ThreadDockState = ThreadDockFrame &
  Readonly<{
    tab: ThreadDockTab
    selection: ThreadDockSelections
    touchedAt: number
  }>

export type ThreadDockFrame = Readonly<RightSidebarRoute & { open: boolean; width: number }>

type ThreadDockRecord = Readonly<Record<string, ThreadDockState>>

export type ThreadSubagentSlot = Readonly<{ paneKey: string; element: HTMLElement }>

export const THREAD_DOCK_TOGGLE_ID = 'shell-chat-dock-toggle'

const STORAGE_KEY = 'orca.overrides.threadDock'
const LAST_WIDTH_KEY = 'orca.overrides.threadDock.lastWidth'
export const THREAD_DOCK_DEFAULT_WIDTH = 400
const MAX_STORED_THREADS = 200
const NO_SELECTION: ThreadDockSelections = { subagent: null, diff: null }
const STAGING_AREAS: readonly GitStagingArea[] = ['staged', 'unstaged', 'untracked']

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

function parseTab(raw: unknown): ThreadDockTab {
  return raw === 'subagent' || raw === 'diff' ? raw : 'sidebar'
}

function parseDiffSelection(raw: unknown): ThreadDiffSelection | null {
  if (!isRecord(raw) || typeof raw.path !== 'string') {
    return null
  }
  const area = STAGING_AREAS.find((candidate) => candidate === raw.area)
  return area ? { path: raw.path, area } : null
}

function parseSelection(raw: unknown): ThreadDockSelections {
  if (!isRecord(raw)) {
    return NO_SELECTION
  }
  return {
    subagent:
      isRecord(raw.subagent) && typeof raw.subagent.agentId === 'string'
        ? { agentId: raw.subagent.agentId }
        : null,
    diff: parseDiffSelection(raw.diff)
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

function parseRecord(raw: unknown): ThreadDockRecord | null {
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

function parseWidth(raw: unknown): number | null {
  return typeof raw === 'number' && Number.isFinite(raw) ? raw : null
}

let record: ThreadDockRecord | null = null
let subagentSlot: ThreadSubagentSlot | null = null
const openerByPaneKey = new Map<string, WeakRef<HTMLElement>>()
const listeners = new Set<() => void>()

function currentRecord(): ThreadDockRecord {
  record ??= readStored(STORAGE_KEY, parseRecord, {})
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
    width: readStored(LAST_WIDTH_KEY, parseWidth, THREAD_DOCK_DEFAULT_WIDTH),
    rightSidebarTab: 'explorer',
    rightSidebarExplorerView: 'files',
    tab: 'sidebar',
    selection: NO_SELECTION,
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
    sameThreadDiffSelection(left.selection.diff, right.selection.diff)
  )
}

export function sameThreadDiffSelection(
  left: ThreadDiffSelection | null,
  right: ThreadDiffSelection | null
): boolean {
  return left?.path === right?.path && left?.area === right?.area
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
