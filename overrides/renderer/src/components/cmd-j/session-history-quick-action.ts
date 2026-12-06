import { History } from 'lucide-react'
import type { CmdJQuickAction } from '@upstream/components/cmd-j/quick-actions'
import {
  navigateFromRail,
  returnToTerminalView,
  type RailNavigationStore
} from '@/components/app-rail/app-rail-navigation'
import { translate } from '@/i18n/i18n'
import { useAppStore } from '@/store/index'

export const OPEN_SESSION_HISTORY_ACTION_ID = 'open-session-history'

function afterRender(task: () => void): void {
  window.setTimeout(task, 0)
}

export function showSessionHistory(
  store: RailNavigationStore,
  defer: (task: () => void) => void = afterRender
): void {
  const leavingPage = store.getState().activeView !== 'terminal'
  returnToTerminalView(store)
  store.getState().setRightSidebarOpen(true)
  const routeToVault = (): void =>
    store.getState().setRightSidebarTab('vault', { focusVaultSearch: true })
  routeToVault()
  if (leavingPage) {
    defer(routeToVault)
  }
}

export function openSessionHistoryAction(): CmdJQuickAction {
  const title = translate('overrides.palette.openSessionHistory', 'Open session history')
  return {
    id: OPEN_SESSION_HISTORY_ACTION_ID,
    kind: 'action',
    title,
    description: '',
    icon: History,
    verbKeywords: [
      title,
      'open session history',
      'session history',
      'history',
      'sessions',
      'agents',
      'vault'
    ],
    isAvailable: () => ({ available: true }),
    run: async () => {
      navigateFromRail(() => showSessionHistory(useAppStore))
      return { status: 'ok' }
    }
  }
}
