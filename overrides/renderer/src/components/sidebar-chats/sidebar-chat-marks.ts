import React from 'react'
import { usePersistedState } from '@/lib/local-preference'
import type { SidebarChatDoneRecord } from '@/components/sidebar-chats/sidebar-chat-projections'

const PINNED_STORAGE_KEY = 'orca.overrides.sidebarChats.pinned'
const DONE_STORAGE_KEY = 'orca.overrides.sidebarChats.done'
const DONE_OPEN_STORAGE_KEY = 'orca.overrides.sidebarChats.doneOpen'
const NO_PINNED: readonly string[] = []
const NO_DONE: SidebarChatDoneRecord = {}

function parsePinned(raw: unknown): readonly string[] | null {
  return Array.isArray(raw) && raw.every((item) => typeof item === 'string') ? raw : null
}

function parseDone(raw: unknown): SidebarChatDoneRecord | null {
  if (typeof raw !== 'object' || raw === null || Array.isArray(raw)) {
    return null
  }
  const record: Record<string, number> = {}
  for (const [key, value] of Object.entries(raw)) {
    if (typeof value === 'number') {
      record[key] = value
    }
  }
  return record
}

function parseFlag(raw: unknown): boolean | null {
  return typeof raw === 'boolean' ? raw : null
}

export type SidebarChatMarks = Readonly<{
  pinned: ReadonlySet<string>
  done: SidebarChatDoneRecord
  togglePin: (rowKey: string) => void
  markDone: (rowKey: string, lastActivityAt: number) => void
  restore: (rowKey: string) => void
}>

export function useSidebarChatMarks(): SidebarChatMarks {
  const [pinnedKeys, setPinnedKeys] = usePersistedState(PINNED_STORAGE_KEY, parsePinned, NO_PINNED)
  const [done, setDone] = usePersistedState(DONE_STORAGE_KEY, parseDone, NO_DONE)
  return React.useMemo(
    () => ({
      pinned: new Set(pinnedKeys),
      done,
      togglePin: (rowKey) =>
        setPinnedKeys(
          pinnedKeys.includes(rowKey)
            ? pinnedKeys.filter((key) => key !== rowKey)
            : [...pinnedKeys, rowKey]
        ),
      markDone: (rowKey, lastActivityAt) => setDone({ ...done, [rowKey]: lastActivityAt }),
      restore: (rowKey) => {
        const { [rowKey]: _removed, ...rest } = done
        setDone(rest)
      }
    }),
    [pinnedKeys, done, setPinnedKeys, setDone]
  )
}

export function useSidebarDoneOpen(): readonly [boolean, (next: boolean) => void] {
  return usePersistedState(DONE_OPEN_STORAGE_KEY, parseFlag, false)
}
