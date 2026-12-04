import { useAppStore } from '@/store/index'
import { readStored, writeStored } from '@/lib/local-preference'

const HIDDEN_BY_DEFAULT_KEY = 'orca.overrides.statusBar.hiddenByDefault'

function parseApplied(raw: unknown): boolean | null {
  return typeof raw === 'boolean' ? raw : null
}

function hideOnce(): void {
  writeStored(HIDDEN_BY_DEFAULT_KEY, true)
  useAppStore.getState().setStatusBarVisible(false)
}

export function hideStatusBarByDefault(): () => void {
  if (readStored(HIDDEN_BY_DEFAULT_KEY, parseApplied, false)) {
    return () => undefined
  }
  if (useAppStore.getState().persistedUIReady) {
    hideOnce()
    return () => undefined
  }
  const unsubscribe = useAppStore.subscribe((state) => {
    if (state.persistedUIReady) {
      unsubscribe()
      hideOnce()
    }
  })
  return unsubscribe
}
