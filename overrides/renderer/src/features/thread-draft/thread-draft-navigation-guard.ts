export type ThreadDraftNavigationGuard = Readonly<{
  reset: (key: string) => void
  observe: (key: string) => void
  suspendDuring: <T>(run: () => T, readKey: () => string) => T
}>

export function createThreadDraftNavigationGuard(
  onNavigate: () => void
): ThreadDraftNavigationGuard {
  let last = ''
  let suspended = 0
  return {
    reset: (key) => {
      last = key
    },
    observe: (key) => {
      if (suspended > 0 || key === last) {
        return
      }
      last = key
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
