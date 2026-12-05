type ClosedTerminalTabListener = (tabId: string, worktreeId: string | null) => void

const listeners = new Set<ClosedTerminalTabListener>()

export function announceClosedTerminalTab(tabId: string, worktreeId: string | null): void {
  for (const listener of listeners) {
    listener(tabId, worktreeId)
  }
}

export function subscribeClosedTerminalTabs(listener: ClosedTerminalTabListener): () => void {
  listeners.add(listener)
  return () => {
    listeners.delete(listener)
  }
}
