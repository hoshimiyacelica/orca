import { useCallback } from 'react'
import { useNativeChatViewGuard } from '@/components/native-chat/pane/ownership/native-chat-view-memory'
import {
  NO_PENDING_PICKS,
  type PendingPick
} from '@/components/native-chat/session/options/controls/native-chat-session-option-pending-pick'

export function useNativeChatSessionOptionPicks(): {
  pending: ReadonlyMap<string, PendingPick>
  markPending: (id: string) => (pick: PendingPick | null) => void
} {
  const [pending, setPending] = useNativeChatViewGuard('session-option-picks', NO_PENDING_PICKS)
  const markPending = useCallback(
    (id: string) => (pick: PendingPick | null) => {
      setPending((current) => {
        const next = new Map(current)
        if (pick === null) {
          next.delete(id)
        } else {
          next.set(id, pick)
        }
        return next.size === 0 ? NO_PENDING_PICKS : next
      })
    },
    [setPending]
  )
  return { pending, markPending }
}
