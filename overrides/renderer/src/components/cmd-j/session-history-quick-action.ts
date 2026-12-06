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

export function showSessionHistory(store: RailNavigationStore): void {
  returnToTerminalView(store)
  const state = store.getState()
  state.setRightSidebarOpen(true)
  state.setRightSidebarTab('vault', { focusVaultSearch: true })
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
