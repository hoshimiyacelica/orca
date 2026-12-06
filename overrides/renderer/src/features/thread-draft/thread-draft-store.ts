import { useSyncExternalStore } from 'react'
import type { TuiAgent } from '@shared/agent-launch/catalog/tui-agent'
import type {
  DraftModelSelection,
  ThreadDraftReason,
  ThreadDraftTarget
} from '@/features/thread-draft/thread-draft-model'

export const THREAD_DRAFT_SCOPE_KEY = 'thread-draft'

export type ThreadDraftState = Readonly<{
  id: string
  target: ThreadDraftTarget
  reason: ThreadDraftReason
  agent: TuiAgent | null
  selection: DraftModelSelection | null
  explicitSelection: boolean
  options: Readonly<Record<string, string>>
  focusRequest: number
}>

let current: ThreadDraftState | null = null
const listeners = new Set<() => void>()
const chatSelections = new Map<string, DraftModelSelection>()

function emit(): void {
  for (const listener of listeners) {
    listener()
  }
}

function subscribe(listener: () => void): () => void {
  listeners.add(listener)
  return () => listeners.delete(listener)
}

function snapshot(): ThreadDraftState | null {
  return current
}

export function readThreadDraft(): ThreadDraftState | null {
  return current
}

export function useThreadDraft(): ThreadDraftState | null {
  return useSyncExternalStore(subscribe, snapshot)
}

export function useThreadDraftOpen(): boolean {
  return useSyncExternalStore(subscribe, () => current !== null)
}

export function subscribeThreadDraft(listener: () => void): () => void {
  return subscribe(listener)
}

export function writeThreadDraft(next: ThreadDraftState | null): void {
  if (next === current) {
    return
  }
  current = next
  emit()
}

export function updateThreadDraft(
  id: string,
  patch: (draft: ThreadDraftState) => ThreadDraftState
): void {
  if (current?.id === id) {
    writeThreadDraft(patch(current))
  }
}

export function closeThreadDraft(): void {
  writeThreadDraft(null)
}

export function recordChatModelSelection(
  tabId: string,
  selection: DraftModelSelection | undefined
): void {
  if (selection) {
    chatSelections.set(tabId, selection)
  } else {
    chatSelections.delete(tabId)
  }
}

export function readChatModelSelection(tabId: string | undefined): DraftModelSelection | undefined {
  return tabId ? chatSelections.get(tabId) : undefined
}
