import React from 'react'
import { usePersistedState } from '@/lib/local-preference'
import type { SidebarChatDoneRecord } from '@/components/sidebar-chats/sidebar-chat-projections'

const DONE_STORAGE_KEY = 'orca.overrides.sidebarChats.done'
const NO_DONE: SidebarChatDoneRecord = {}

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

export type SidebarChatMarks = Readonly<{
  done: SidebarChatDoneRecord
  markDone: (rowKey: string, lastActivityAt: number) => void
  restore: (rowKey: string) => void
}>

export function useSidebarChatMarks(): SidebarChatMarks {
  const [done, setDone] = usePersistedState(DONE_STORAGE_KEY, parseDone, NO_DONE)
  return React.useMemo(
    () => ({
      done,
      markDone: (rowKey, lastActivityAt) => setDone({ ...done, [rowKey]: lastActivityAt }),
      restore: (rowKey) => {
        const { [rowKey]: _removed, ...rest } = done
        setDone(rest)
      }
    }),
    [done, setDone]
  )
}
