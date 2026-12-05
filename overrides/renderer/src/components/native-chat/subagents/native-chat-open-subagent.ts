import { useCallback, useSyncExternalStore } from 'react'
import { isEditableTarget } from '@/lib/text-input/focus/editable-target'
import { useAppStore } from '@/store/index'
import {
  selectActiveChatThreadPaneKey,
  useActiveChatDock
} from '@/features/thread-workspace/active-chat-thread'
import {
  openThreadDock,
  readThreadDock,
  retireThreadDocks,
  selectThreadSubagent,
  subscribeThreadDock
} from '@/features/thread-workspace/thread-dock-store'

export const NATIVE_CHAT_SUBAGENT_SHEET_ATTRIBUTE = 'data-native-chat-subagent-sheet'
export const NATIVE_CHAT_SUBAGENT_SHEET_CLOSE_ATTRIBUTE = 'data-native-chat-subagent-sheet-close'

export type NativeChatSubagentView = {
  agentId: string | null
  open: (agentId: string | null) => void
  noteParent?: (parentId: string | null) => void
  sheet?: NativeChatSubagentSheetControls
}

export type NativeChatSubagentSheetControls = {
  titleId: string
  stop?: React.ReactNode
  waiting?: string | null
  showWaiting: (agentId: string | null) => void
}

export type NativeChatOpenSubagent = { agentId: string; parentId: string | null }

const inPlaceByPane = new Map<string, string>()
const parentByPane = new Map<string, NativeChatOpenSubagent>()
const viewByPane = new Map<string, NativeChatOpenSubagent>()
const openerByPane = new Map<string, WeakRef<Element> | 'prompt'>()
const promptFocusByPane = new Map<string, string>()
const listeners = new Set<() => void>()

function opensInThreadPane(paneKey: string): boolean {
  return selectActiveChatThreadPaneKey(useAppStore.getState()) === paneKey
}

function openAgentId(paneKey: string, inDock = opensInThreadPane(paneKey)): string | null {
  return inDock
    ? (readThreadDock(paneKey).selection.subagent?.agentId ?? null)
    : (inPlaceByPane.get(paneKey) ?? null)
}

function subscribe(listener: () => void): () => void {
  listeners.add(listener)
  const unsubscribeThreadPane = subscribeThreadDock(listener)
  return () => {
    listeners.delete(listener)
    unsubscribeThreadPane()
  }
}

function publish(): void {
  for (const listener of listeners) {
    listener()
  }
}

function readOpen(
  paneKey: string,
  inDock = opensInThreadPane(paneKey)
): NativeChatOpenSubagent | null {
  const agentId = openAgentId(paneKey, inDock)
  if (agentId === null) {
    viewByPane.delete(paneKey)
    return null
  }
  const noted = parentByPane.get(paneKey)
  const parentId = noted?.agentId === agentId ? noted.parentId : null
  const cached = viewByPane.get(paneKey)
  if (cached?.agentId === agentId && cached.parentId === parentId) {
    return cached
  }
  const view = { agentId, parentId }
  viewByPane.set(paneKey, view)
  return view
}

export function openNativeChatSubagent(paneKey: string, agentId: string | null): void {
  if (openAgentId(paneKey) === agentId) {
    if (agentId !== null && opensInThreadPane(paneKey)) {
      openThreadDock(paneKey, 'subagent')
    }
    return
  }
  if (promptFocusByPane.get(paneKey) !== agentId) {
    promptFocusByPane.delete(paneKey)
  }
  if (agentId !== null && openAgentId(paneKey) === null && document.activeElement) {
    openerByPane.set(paneKey, new WeakRef(document.activeElement))
  }
  if (opensInThreadPane(paneKey)) {
    selectThreadSubagent(paneKey, agentId)
    return
  }
  if (agentId === null) {
    inPlaceByPane.delete(paneKey)
  } else {
    inPlaceByPane.set(paneKey, agentId)
  }
  publish()
}

export function releaseNativeChatSubagentInPlace(paneKey: string): void {
  if (inPlaceByPane.delete(paneKey)) {
    publish()
  }
}

export function closeNativeChatSubagentToPrompt(paneKey: string): void {
  if (openAgentId(paneKey) !== null) {
    openerByPane.set(paneKey, 'prompt')
  }
  openNativeChatSubagent(paneKey, null)
}

export function openNativeChatSubagentToPrompt(paneKey: string, agentId: string): void {
  promptFocusByPane.set(paneKey, agentId)
  openNativeChatSubagent(paneKey, agentId)
}

export function takeNativeChatSubagentPromptFocus(paneKey: string, agentId: string): boolean {
  if (promptFocusByPane.get(paneKey) !== agentId) {
    return false
  }
  promptFocusByPane.delete(paneKey)
  return true
}

export function takeNativeChatSubagentOpener(paneKey: string): Element | 'prompt' | undefined {
  const opener = openerByPane.get(paneKey)
  openerByPane.delete(paneKey)
  if (opener === 'prompt' || opener === undefined) {
    return opener
  }
  const element = opener.deref()
  return element?.isConnected ? element : undefined
}

export function retireNativeChatSubagentViews(tabId: string): void {
  const prefix = `${tabId}:`
  let retired = false
  for (const map of [inPlaceByPane, parentByPane, viewByPane, openerByPane, promptFocusByPane]) {
    for (const paneKey of map.keys()) {
      if (paneKey.startsWith(prefix)) {
        map.delete(paneKey)
        retired = true
      }
    }
  }
  retireThreadDocks(prefix)
  if (retired) {
    publish()
  }
}

export function noteNativeChatSubagentParent(
  paneKey: string,
  agentId: string,
  parentId: string | null
): void {
  const noted = parentByPane.get(paneKey)
  if (
    openAgentId(paneKey) === agentId &&
    (noted?.agentId !== agentId || noted.parentId !== parentId)
  ) {
    parentByPane.set(paneKey, { agentId, parentId })
    publish()
  }
}

export function backFromNativeChatSubagent(paneKey: string): void {
  openNativeChatSubagent(paneKey, readOpen(paneKey)?.parentId ?? null)
}

export function useNativeChatOpenSubagent(paneKey: string): NativeChatOpenSubagent | null {
  const inDock = useActiveChatDock(paneKey)
  const read = useCallback(() => readOpen(paneKey, inDock), [paneKey, inDock])
  return useSyncExternalStore(subscribe, read, read)
}

export function closeNativeChatSubagentOnEscape(
  event: Pick<
    React.KeyboardEvent,
    'key' | 'defaultPrevented' | 'target' | 'currentTarget' | 'preventDefault'
  >,
  paneKey: string,
  fromTextFields = false
): void {
  const target = event.target
  if (
    event.key !== 'Escape' ||
    event.defaultPrevented ||
    openAgentId(paneKey) === null ||
    !(target instanceof Element) ||
    !event.currentTarget.contains(target) ||
    (!fromTextFields && isEditableTarget(target)) ||
    target.closest(
      `[role="menu"], [role="listbox"], [role="dialog"]:not([${NATIVE_CHAT_SUBAGENT_SHEET_ATTRIBUTE}])`
    ) !== null
  ) {
    return
  }
  event.preventDefault()
  backFromNativeChatSubagent(paneKey)
}
