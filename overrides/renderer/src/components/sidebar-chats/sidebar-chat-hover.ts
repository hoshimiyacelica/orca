import React from 'react'

export type SidebarChatHoverTarget = Readonly<{
  key: string
  element: HTMLElement
  shownAt: number
}>

let target: SidebarChatHoverTarget | null = null
const listeners = new Set<() => void>()

export function setSidebarChatHover(next: SidebarChatHoverTarget | null): void {
  if (target?.key === next?.key && target?.element === next?.element) {
    return
  }
  target = next
  for (const listener of listeners) {
    listener()
  }
}

function subscribe(listener: () => void): () => void {
  listeners.add(listener)
  return () => {
    listeners.delete(listener)
  }
}

export function useSidebarChatHover(): SidebarChatHoverTarget | null {
  return React.useSyncExternalStore(subscribe, () => target)
}
