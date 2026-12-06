import { memo, Suspense, useCallback, useRef } from 'react'
import { lazyWithRetry as lazy } from '@/app-shell/startup/lazy-with-retry'
import { useTranslate } from '@/i18n/use-translate'
import { useAppStore } from '@/store/index'
import { usePluginViewCaptureStore } from '@/store/plugins/capture/plugin-view-capture'
import { useBotShareReceiveRequest } from '@/components/bots/sharing/bot-share-receive-open'
import { useHandToBotRequest } from '@/components/bots/hand-to-bot/hand-to-bot-open'
import { SlackSetupMount } from '@/components/bots/slack/SlackSetupMount'
import { SharedBotPendingPage } from '@/components/bots/SharedBotPendingPage'
import { pendingCreationOpensNativeChat } from '@/lib/workspace/creation/pending-worktree-creation'
import Sidebar from '@/components/sidebar/index'
import RightSidebar from '@/components/right-sidebar/RightSidebar'
import { RecoverableRenderErrorBoundary } from '@/components/error-boundaries/RecoverableRenderErrorBoundary'
import { FloatingTerminalToggleButton } from '@/components/floating-terminal/trigger/FloatingTerminalToggleButton'
import { TerminalWorkbenchContainer } from '@/components/terminal/workbench/TerminalWorkbenchContainer'
import type { VirtualizedScrollAnchor } from '@/lib/list-interaction/virtualized-scrolling/useVirtualizedScrollAnchor'
import { useRailPageFocusRecovery } from '@/app-shell/chrome/use-rail-page-focus-recovery'
import type { AppChromeLayout } from '@/app-shell/chrome/use-app-chrome-layout'
import type { FloatingWorkspacePanelState } from '@/components/floating-terminal/workspace/use-floating-workspace-panel'
import { ShellHeader } from '@/app-shell/shell-header/ShellHeader'
import { SidebarChatRowsProvider } from '@/components/sidebar-chats/sidebar-chat-rows-context'
import { selectActiveChatThreadPaneKey } from '@/features/thread-workspace/active-chat-thread'
import { ThreadWorkspaceRow } from '@/features/thread-workspace/ThreadWorkspaceRow'
import { useThreadDockFrameSync } from '@/features/thread-workspace/use-thread-dock-frame-sync'
import { useThreadDiffSelectionFollow } from '@/features/thread-workspace/thread-diff-selection'
import { useThreadTerminalSelectionPrune } from '@/features/thread-workspace/thread-terminal-selection'
import { ThreadDraftSurface } from '@/features/thread-draft/ThreadDraftSurface'
import { useThreadDraftOpen } from '@/features/thread-draft/thread-draft-store'

const MemoFloatingTerminalToggleButton = memo(FloatingTerminalToggleButton)

const Landing = lazy(() => import('@/components/onboarding/landing/Landing'))
const WorktreeCreationPanel = lazy(
  () => import('@/components/worktree-creation/WorktreeCreationPanel')
)
const PendingNativeChatCreation = lazy(
  () => import('@/components/worktree-creation/PendingNativeChatCreation')
)
const TaskPage = lazy(() => import('@/components/task-page/TaskPage'))
const AutomationsPage = lazy(() => import('@/components/automations/AutomationsPage'))
const ActivityPrototypePage = lazy(() => import('@/components/activity/ActivityPrototypePage'))
const Settings = lazy(() => import('@/components/settings/Settings'))
const SkillsPage = lazy(() => import('@/components/skills/SkillsPage'))
const ArtifactsPage = lazy(() => import('@/components/artifacts/ArtifactsPage'))
const WorkspaceSpacePage = lazy(() => import('@/components/workspace-space/WorkspaceSpacePage'))
const MobilePage = lazy(() => import('@/components/mobile/MobilePage'))
const PluginsPage = lazy(() => import('@/components/plugins/PluginsPage'))
const HandToBotFlow = lazy(() =>
  import('@/components/bots/hand-to-bot/HandToBotFlow').then((module) => ({
    default: module.HandToBotFlow
  }))
)
const BotTemplatesDialog = lazy(() => import('@/components/bots/templates/BotTemplatesDialog'))
const BotShareReceiveFlow = lazy(() =>
  import('@/components/bots/sharing/BotShareReceiveFlow').then((module) => ({
    default: module.BotShareReceiveFlow
  }))
)
const GitHubInstallMount = lazy(() =>
  import('@/components/bots/github/GitHubInstallMount').then((module) => ({
    default: module.GitHubInstallMount
  }))
)
const Terminal = lazy(() => import('@/components/terminal/workbench/Terminal'))

type WorktreeSidebarScrollRefs = {
  scrollOffsetRef: React.MutableRefObject<number>
  scrollAnchorRef: React.MutableRefObject<VirtualizedScrollAnchor>
}

function WorktreeSidebar({
  layout,
  scrollRefs
}: {
  layout: AppChromeLayout
  scrollRefs: WorktreeSidebarScrollRefs
}): React.JSX.Element {
  const t = useTranslate()
  return (
    <RecoverableRenderErrorBoundary
      boundaryId="sidebar.worktrees"
      surface="sidebar"
      resetKey={layout.activeView}
      title={t('auto.App.1468601e7b', 'The workspace list hit an error.')}
      description={
        layout.leftTitlebarChromeLayout.shouldMount
          ? t(
              'auto.App.bdc71dddc9',
              'The active workspace remains open. Retry the list or switch views.'
            )
          : t(
              'auto.App.cba0fafda5',
              'The active page remains open. Retry the list or switch views.'
            )
      }
    >
      <Sidebar
        worktreeScrollOffsetRef={scrollRefs.scrollOffsetRef}
        worktreeScrollAnchorRef={scrollRefs.scrollAnchorRef}
      />
    </RecoverableRenderErrorBoundary>
  )
}
function PendingCreationSurface(props: {
  creationId: string
  reserveCollapsedSidebarHeaderSpace: boolean
}): React.JSX.Element {
  const opensChat = useAppStore((s) => {
    const entry = s.pendingWorktreeCreations[props.creationId]
    return entry ? pendingCreationOpensNativeChat(entry) : false
  })
  return opensChat ? <PendingNativeChatCreation {...props} /> : <WorktreeCreationPanel {...props} />
}

function BotShareReceiveMount(): React.JSX.Element | null {
  const request = useBotShareReceiveRequest()
  return request ? (
    <Suspense fallback={null}>
      <BotShareReceiveFlow key={request.key} request={request} />
    </Suspense>
  ) : null
}

function BotTemplatesMount(): React.JSX.Element | null {
  const open = useAppStore((s) => s.activeModal === 'bot-templates')
  return open ? (
    <Suspense fallback={null}>
      <BotTemplatesDialog />
    </Suspense>
  ) : null
}

function HandToBotMount(): React.JSX.Element | null {
  const request = useHandToBotRequest()
  return request ? (
    <Suspense fallback={null}>
      <HandToBotFlow key={request.key} request={request} />
    </Suspense>
  ) : null
}

function ActivePage({ layout }: { layout: AppChromeLayout }): React.JSX.Element {
  const { activeView, hasActiveWorktree, activePendingCreationId, creationLayoutActive } = layout
  return (
    <>
      {activeView === 'settings' ? <Settings /> : null}
      {activeView === 'skills' ? <SkillsPage /> : null}
      {activeView === 'artifacts' ? <ArtifactsPage /> : null}
      {activeView === 'tasks' ? <TaskPage /> : null}
      {activeView === 'automations' ? <AutomationsPage /> : null}
      {activeView === 'activity' ? <ActivityPrototypePage /> : null}
      {activeView === 'space' ? <WorkspaceSpacePage /> : null}
      {activeView === 'mobile' ? <MobilePage /> : null}
      {activeView === 'plugins' ? <PluginsPage /> : null}
      <BotShareReceiveMount />
      <BotTemplatesMount />
      <HandToBotMount />
      <SlackSetupMount />
      <Suspense fallback={null}>
        <GitHubInstallMount />
      </Suspense>
      {activeView === 'terminal' && creationLayoutActive && activePendingCreationId ? (
        <PendingCreationSurface
          creationId={activePendingCreationId}
          reserveCollapsedSidebarHeaderSpace={false}
        />
      ) : null}
      {activeView === 'terminal' && !hasActiveWorktree && !creationLayoutActive ? (
        <Landing />
      ) : null}
      {activeView === 'terminal' ? <ThreadDraftSurface /> : null}
    </>
  )
}

export function AppWorkspaceShell(props: {
  layout: AppChromeLayout
  floatingWorkspace: FloatingWorkspacePanelState
}): React.JSX.Element {
  const t = useTranslate()
  const { layout, floatingWorkspace } = props
  const pageColumnRef = useRef<HTMLDivElement | null>(null)
  useRailPageFocusRecovery(pageColumnRef)
  const scrollOffsetRef = useRef(0)
  const scrollAnchorRef = useRef<VirtualizedScrollAnchor>(null)
  const sidebarScrollRefs = { scrollOffsetRef, scrollAnchorRef }
  const { setOpenWithFocus } = floatingWorkspace
  const capturingPluginShot = usePluginViewCaptureStore((s) => s.capturing)
  const activeThreadPaneKey = useAppStore(selectActiveChatThreadPaneKey)
  const draftOpen = useThreadDraftOpen()
  const threadPaneKey = draftOpen ? null : activeThreadPaneKey
  useThreadDockFrameSync()
  useThreadDiffSelectionFollow()
  useThreadTerminalSelectionPrune()
  const toggleFloatingWorkspace = useCallback(
    () => setOpenWithFocus((open) => !open),
    [setOpenWithFocus]
  )

  return (
    <RecoverableRenderErrorBoundary
      boundaryId="app.workspace-shell"
      surface="workspace-shell"
      resetKey={layout.activeView}
      title={t('auto.App.df1d56bf87', 'The workspace shell hit an error.')}
      description={t(
        'auto.App.8504ddf267',
        'The app is still running. Retry the shell or use the menu to report the crash details.'
      )}
    >
      <SidebarChatRowsProvider>
        <div
          data-shell-frame=""
          className="flex min-h-0 flex-1 flex-col overflow-hidden bg-background"
        >
          <ShellHeader layout={layout} />
          <div data-shell-cards="" className="flex min-h-0 flex-1 flex-row px-3 pb-3">
            {layout.showSidebar ? (
              <div className={`flex min-h-0 shrink-0${layout.sidebarOpen ? ' mr-3' : ''}`}>
                <WorktreeSidebar layout={layout} scrollRefs={sidebarScrollRefs} />
              </div>
            ) : null}
            <ThreadWorkspaceRow
              paneKey={threadPaneKey}
              dockOpen={layout.rightSidebarOpen}
              dock={
                layout.showRightSidebarControls ? (
                  <RecoverableRenderErrorBoundary
                    boundaryId="right-sidebar"
                    surface="right-sidebar"
                    resetKey={
                      layout.rightSidebarTab === 'explorer'
                        ? `${layout.rightSidebarTab}:${layout.rightSidebarExplorerView}`
                        : layout.rightSidebarTab
                    }
                    title={t('auto.App.ed6b168d00', 'The right sidebar hit an error.')}
                    description={t(
                      'auto.App.8d1e160ed1',
                      'Retry the sidebar or switch tabs to reload this surface.'
                    )}
                  >
                    <RightSidebar />
                  </RecoverableRenderErrorBoundary>
                ) : null
              }
            >
              <main
                data-shell-conversation-card=""
                data-workspace-shell-content=""
                className={`relative flex min-h-0 min-w-0 flex-1 flex-col overflow-clip rounded-[12px] border border-border bg-chat-canvas${threadPaneKey === null ? '' : ' isolate'}`}
              >
                <div
                  ref={pageColumnRef}
                  data-app-page-column=""
                  className="relative flex min-h-0 min-w-0 flex-1 flex-col"
                >
                  {layout.shouldMountTerminalWorkbench ? (
                    <TerminalWorkbenchContainer isVisible={layout.terminalWorkbenchVisible}>
                      <Suspense fallback={null}>
                        <RecoverableRenderErrorBoundary
                          boundaryId="terminal.workbench"
                          surface="terminal-workbench"
                          resetKey="terminal"
                          title={t('auto.App.5a9519aef0', 'The workspace workbench hit an error.')}
                          description={t(
                            'auto.App.98d4ea2823',
                            'Terminal, browser, or editor rendering failed in this workspace. Retry to remount it.'
                          )}
                        >
                          <Terminal />
                        </RecoverableRenderErrorBoundary>
                      </Suspense>
                    </TerminalWorkbenchContainer>
                  ) : null}
                  <Suspense fallback={null}>
                    <RecoverableRenderErrorBoundary
                      boundaryId={`page.${layout.activeView}`}
                      surface="page"
                      resetKey={layout.activeView}
                      title={t('auto.App.b7a714db1e', 'This page hit an error.')}
                      description={t(
                        'auto.App.03a14f6b5b',
                        'Retry the page or navigate to another Orca surface.'
                      )}
                    >
                      <ActivePage layout={layout} />
                    </RecoverableRenderErrorBoundary>
                  </Suspense>
                  <SharedBotPendingPage />
                </div>
                {floatingWorkspace.showToggleButton && !capturingPluginShot ? (
                  <MemoFloatingTerminalToggleButton
                    open={floatingWorkspace.open}
                    onToggle={toggleFloatingWorkspace}
                  />
                ) : null}
              </main>
            </ThreadWorkspaceRow>
          </div>
        </div>
      </SidebarChatRowsProvider>
    </RecoverableRenderErrorBoundary>
  )
}
