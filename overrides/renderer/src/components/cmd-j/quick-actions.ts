import {
  Activity,
  BookOpen,
  CalendarClock,
  Files,
  LayoutGrid,
  List,
  PanelBottom,
  Puzzle,
  Settings,
  Smartphone
} from 'lucide-react'
import type { LucideIcon } from 'lucide-react'
import {
  getCmdJQuickActions as getUpstreamCmdJQuickActions,
  type CmdJQuickAction
} from '@upstream/components/cmd-j/quick-actions'
import { activateRailDestination } from '@/components/app-rail/app-rail-destinations'
import { navigateFromRail } from '@/components/app-rail/app-rail-navigation'
import { openSessionHistoryAction } from '@/components/cmd-j/session-history-quick-action'
import { translate } from '@/i18n/i18n'
import { createLocalizedCatalog } from '@/i18n/localized-catalog'
import { useAppStore } from '@/store/index'
import type { AppState } from '@/store/types'
import '@/i18n/ja-overrides-catalog'

export {
  CREATE_WORKSPACE_QUICK_ACTION_ID,
  runBrowserWorkspaceAction,
  runWorkspaceAction,
  type CmdJQuickActionRunResult
} from '@upstream/components/cmd-j/quick-actions'
export type { CmdJQuickAction }

type ShellPageId = Exclude<AppState['activeView'], 'terminal'>

export type ShellPage = {
  id: ShellPageId
  titleKey: string
  englishTitle: string
  icon: LucideIcon
  open: () => void
}

function openNonRailPage(id: ShellPageId, open: (state: AppState) => void): void {
  navigateFromRail(() => {
    if (useAppStore.getState().activeView === 'settings') {
      useAppStore.getState().closeSettingsPage()
    }
    const state = useAppStore.getState()
    if (state.activeView !== id) {
      open(state)
    }
  })
}

function openSettings(): void {
  const state = useAppStore.getState()
  if (state.activeView !== 'settings') {
    state.openSettingsPage()
  }
}

export const SHELL_PAGES: readonly ShellPage[] = [
  {
    id: 'tasks',
    titleKey: 'auto.components.sidebar.SidebarNav.fee535205b',
    englishTitle: 'Tasks',
    icon: List,
    open: () => activateRailDestination('tasks')
  },
  {
    id: 'automations',
    titleKey: 'auto.components.sidebar.SidebarNav.f323383e9a',
    englishTitle: 'Automations',
    icon: CalendarClock,
    open: () => activateRailDestination('automations')
  },
  {
    id: 'artifacts',
    titleKey: 'auto.components.sidebar.SidebarNav.artifacts',
    englishTitle: 'Artifacts',
    icon: Files,
    open: () => activateRailDestination('artifacts')
  },
  {
    id: 'skills',
    titleKey: 'auto.components.sidebar.SidebarNav.skills',
    englishTitle: 'Skills',
    icon: BookOpen,
    open: () => activateRailDestination('skills')
  },
  {
    id: 'plugins',
    titleKey: 'auto.hooks.useSettingsNavigationMetadata.pluginsTitle',
    englishTitle: 'Plugins',
    icon: Puzzle,
    open: () => activateRailDestination('plugins')
  },
  {
    id: 'mobile',
    titleKey: 'auto.components.sidebar.SidebarNav.1b5c41caee',
    englishTitle: 'Orca Mobile',
    icon: Smartphone,
    open: () => activateRailDestination('mobile')
  },
  {
    id: 'space',
    titleKey: 'auto.components.status.bar.WorkspaceSpaceCompactPanel.8ff597593d',
    englishTitle: 'Space',
    icon: LayoutGrid,
    open: () => openNonRailPage('space', (state) => state.openSpacePage())
  },
  {
    id: 'activity',
    titleKey: 'components.settings.workspaceCleanup.activity.title',
    englishTitle: 'Activity',
    icon: Activity,
    open: () => openNonRailPage('activity', (state) => state.openActivityPage())
  },
  {
    id: 'settings',
    titleKey: 'menu.settings',
    englishTitle: 'Settings',
    icon: Settings,
    open: openSettings
  }
]

function toQuickAction(page: ShellPage): CmdJQuickAction {
  const title = translate(page.titleKey, page.englishTitle)
  const englishName = page.englishTitle.toLowerCase()
  return {
    id: `open-page-${page.id}`,
    kind: 'action',
    title,
    description: '',
    icon: page.icon,
    verbKeywords: [title, englishName, `open ${englishName}`, page.id],
    isAvailable: () => ({ available: true }),
    run: async () => {
      page.open()
      return { status: 'ok' }
    }
  }
}

function toggleStatusBarAction(): CmdJQuickAction {
  const title = translate('overrides.statusBar.toggle', 'Toggle status bar')
  return {
    id: 'toggle-status-bar',
    kind: 'action',
    title,
    description: '',
    icon: PanelBottom,
    verbKeywords: [title, 'toggle status bar', 'status bar', 'statusbar'],
    isAvailable: () => ({ available: true }),
    run: async () => {
      const state = useAppStore.getState()
      state.setStatusBarVisible(!state.statusBarVisible)
      return { status: 'ok' }
    }
  }
}

export const getCmdJQuickActions = createLocalizedCatalog((): CmdJQuickAction[] => [
  ...getUpstreamCmdJQuickActions(),
  ...SHELL_PAGES.map(toQuickAction),
  openSessionHistoryAction(),
  toggleStatusBarAction()
])
