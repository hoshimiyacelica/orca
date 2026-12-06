import { TOGGLE_QUICK_COMMANDS_MENU_EVENT } from '@/lib/terminal/quick-commands/quick-commands-menu-events'
import { TOGGLE_WORKSPACE_BOARD_EVENT } from '@/components/sidebar/workspace-board/surface/useWorkspaceBoardPanel'
import { activateTabNumberShortcut } from '@/lib/keyboard/tab-number-shortcuts'
import { paletteActiveScopeHidesOpenTabs } from '@/components/worktree-jump/palette-active-scope'
import { emitCmdJRowIndexJump } from '@/lib/workspace/search/palette/cmd-j-row-index-jump'
import { openVisibleChatAt } from '@/components/sidebar-chats/visible-chat-order'
import { isGitRepoKind } from '@shared/repository/repo-kind'
import { runBuiltInOrReplacement } from '@/lib/plugins/commands/plugin-command-replacements'
import { useAppStore } from '@/store/index'
import { showWorkspaceListThen } from '@/components/app-rail/app-rail-navigation'
import { isWorkspaceBoardAvailable } from '@shared/settings/workspace-board-availability'
import { toggleAgentDashboardFromShortcut } from '@/hooks/app-commands/agent-dashboard-command'
import { openNewWorkspaceFromShortcut } from '@/hooks/app-commands/new-workspace-command'
import { canNavigateWorktreeHistory } from '@/app-shell/chrome/titlebar-worktree-history-controls'
import { hideStatusBarByDefault } from '@/components/status-bar/status-bar-hidden-by-default'
import { openNewChat } from '@/components/sidebar-chats/open-project-new-chat'
import { opensNewChatFromShortcut } from '@/hooks/app-commands/new-chat-shortcut-eligibility'
import { readThreadDraft } from '@/features/thread-draft/thread-draft-store'

export function registerWorkspaceShortcutIpcBridge(unsubs: (() => void)[]): void {
  unsubs.push(
    window.api.ui.onOpenQuickOpen(() => {
      const store = useAppStore.getState()
      if (store.activeView === 'terminal' && store.activeWorktreeId !== null) {
        store.openModal('quick-open')
      }
    })
  )

  unsubs.push(
    window.api.ui.onToggleQuickCommandsMenu(() => {
      window.dispatchEvent(new CustomEvent(TOGGLE_QUICK_COMMANDS_MENU_EVENT))
    })
  )

  unsubs.push(
    window.api.ui.onOpenNewWorkspace((request?: Readonly<{ draft?: true }>) => {
      const store = useAppStore.getState()
      if (
        request?.draft &&
        opensNewChatFromShortcut({
          activeView: store.activeView,
          activeWorktreeId: store.activeWorktreeId,
          activeModal: store.activeModal,
          draftOpen: readThreadDraft() !== null
        })
      ) {
        openNewChat()
        return
      }
      openNewWorkspaceFromShortcut(store)
    })
  )

  if (window.api.ui.onOpenWorkspaceBoard) {
    unsubs.push(
      window.api.ui.onOpenWorkspaceBoard(() => {
        const store = useAppStore.getState()
        if (store.activeView === 'settings' || !isWorkspaceBoardAvailable(store.settings)) {
          return
        }
        runBuiltInOrReplacement('workspace.openBoard', () => {
          const toggleBoard = (): void => {
            window.dispatchEvent(new CustomEvent(TOGGLE_WORKSPACE_BOARD_EVENT))
          }
          if (showWorkspaceListThen(useAppStore, toggleBoard)) {
            return
          }
          store.setSidebarOpen(true)
          toggleBoard()
        })
      })
    )
  }

  if (window.api.ui.onToggleAgentDashboard) {
    unsubs.push(
      window.api.ui.onToggleAgentDashboard(() => {
        toggleAgentDashboardFromShortcut(useAppStore.getState(), () => {
          void window.api.dashboard.openPopout()
        })
      })
    )
  }

  unsubs.push(
    window.api.ui.onOpenTasks(() => {
      const store = useAppStore.getState()
      if (store.activeView === 'settings' || !store.repos.some((repo) => isGitRepoKind(repo))) {
        return
      }
      runBuiltInOrReplacement('view.tasks', () => store.openTaskPage())
    })
  )

  unsubs.push(
    window.api.ui.onJumpToWorktreeIndex((index) => {
      const store = useAppStore.getState()
      if (store.activeModal === 'worktree-palette') {
        if (!paletteActiveScopeHidesOpenTabs()) {
          emitCmdJRowIndexJump(index)
        }
        return
      }
      if (store.activeView !== 'terminal') {
        return
      }
      openVisibleChatAt(index)
    })
  )

  unsubs.push(
    window.api.ui.onJumpToTabIndex((index) => {
      if (useAppStore.getState().activeModal === 'worktree-palette') {
        return
      }
      activateTabNumberShortcut(index)
    })
  )

  unsubs.push(
    window.api.ui.onWorktreeHistoryNavigate((direction) => {
      const store = useAppStore.getState()
      if (store.activeView !== 'terminal' || !canNavigateWorktreeHistory(store)) {
        return
      }
      if (direction === 'back') {
        runBuiltInOrReplacement('worktree.history.back', () => store.goBackWorktree())
      } else {
        runBuiltInOrReplacement('worktree.history.forward', () => store.goForwardWorktree())
      }
    })
  )

  unsubs.push(
    window.api.ui.onToggleStatusBar(() => {
      const store = useAppStore.getState()
      store.setStatusBarVisible(!store.statusBarVisible)
    })
  )

  unsubs.push(hideStatusBarByDefault())
}
