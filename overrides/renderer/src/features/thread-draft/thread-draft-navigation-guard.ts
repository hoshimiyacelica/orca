export type ThreadDraftNavigationKey = Readonly<{ scope: string; tabId: string }>

export type ThreadDraftNavigationGuard = Readonly<{
  reset: (key: ThreadDraftNavigationKey) => void
  observe: (key: ThreadDraftNavigationKey) => void
  suspendDuring: <T>(run: () => T, readKey: () => ThreadDraftNavigationKey) => T
}>

const INITIAL_KEY: ThreadDraftNavigationKey = { scope: '', tabId: '' }

function sameKey(a: ThreadDraftNavigationKey, b: ThreadDraftNavigationKey): boolean {
  return a.scope === b.scope && a.tabId === b.tabId
}

export function createThreadDraftNavigationGuard(
  onNavigate: () => void,
  consumeBackgroundTab: (tabId: string) => boolean
): ThreadDraftNavigationGuard {
  let last = INITIAL_KEY
  let suspended = 0
  return {
    reset: (key) => {
      last = key
    },
    observe: (key) => {
      if (suspended > 0 || sameKey(key, last)) {
        return
      }
      const onlyTabChanged = key.scope === last.scope
      const hadNoTab = last.tabId === ''
      last = key
      if (onlyTabChanged && hadNoTab && consumeBackgroundTab(key.tabId)) {
        return
      }
      onNavigate()
    },
    suspendDuring: (run, readKey) => {
      suspended += 1
      try {
        return run()
      } finally {
        suspended -= 1
        last = readKey()
      }
    }
  }
}
