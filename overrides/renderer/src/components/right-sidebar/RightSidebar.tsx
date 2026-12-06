import React, { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react'
import { RightSidebarCloseButton } from '@/components/right-sidebar/RightSidebarCloseButton'
import { TooltipProvider } from '@/components/ui/tooltip'
import { useAppStore } from '@/store/index'
import { useShallow } from 'zustand/react/shallow'
import { cn } from '@/lib/class-names'
import { useSidebarResize } from '@/hooks/useSidebarResize'
import { DndContext, PointerSensor, useSensor, useSensors, closestCenter } from '@dnd-kit/core'
import { getTopActivityBarLayout } from '@/components/right-sidebar/activity-bar/activity-bar-overflow'
import { measureTabTitle } from '@/components/right-sidebar/right-sidebar-tab-title-width'
import {
  activityOrderForPage,
  arrangeActivityItems,
  moveStripActivity,
  reorderActivityOrders
} from '@/components/right-sidebar/activity-bar/activity-bar-arrangement'
import { getActiveChecksStatus } from '@/components/right-sidebar/checks-panel/status/active-checks-status'
import {
  RIGHT_SIDEBAR_MIN_WIDTH,
  clampRightSidebarPanelWidth,
  computeMaxRightSidebarPanelWidth,
  RIGHT_SIDEBAR_SIDE_ACTIVITY_BAR_WIDTH as ACTIVITY_BAR_SIDE_WIDTH
} from '@/components/right-sidebar/layout/right-sidebar-width'
import { useTranslate } from '@/i18n/use-translate'
import { useUiLanguageRevision } from '@/i18n/use-ui-language-revision'
import { RightSidebarPanelContent } from '@/components/right-sidebar/right-sidebar-panel-content'
import { useMeasuredWidth } from '@/components/right-sidebar/layout/right-sidebar-measured-width'
import { PanelDragHandleBand } from '@/components/pane-resize/PaneSplitResizeHandle'
import { RightSidebarGutterResizeProvider } from '@/components/right-sidebar/layout/right-sidebar-gutter-resize'
import { useRightSidebarSeamBand } from '@/components/right-sidebar/layout/right-sidebar-seam-band'
import {
  isPairedWebClientWindow,
  shouldRenderDesktopWindowChrome
} from '@/app-shell/chrome/desktop-window-chrome'
import { getRendererAppPlatform } from '@/app-shell/platform/renderer-app-platform'
import { RightSidebarSideActivityBar } from '@/components/right-sidebar/activity-bar/RightSidebarSideActivityBar'
import { RightSidebarTopActivityBar } from '@/components/right-sidebar/activity-bar/right-sidebar-top-activity-bar'
import { cancelActivityBarFocusHandoff } from '@/components/right-sidebar/activity-bar/activity-bar-focus-handoff'
import { activityBarDragAnnouncements } from '@/components/right-sidebar/activity-bar/activity-bar-drag-announcements'
import {
  RIGHT_SIDEBAR_TOP_ACTIVITY_STRIP_PADDING,
  RIGHT_SIDEBAR_WINDOWS_TOP_ACTIVITY_STRIP_PADDING
} from '@/components/right-sidebar/layout/right-sidebar-titlebar-drag-regions'
import { useRightSidebarActivityItems } from '@/components/right-sidebar/activity-bar/use-right-sidebar-activity-items'
import { useRightSidebarTabRouting } from '@/components/right-sidebar/activity-bar/use-right-sidebar-tab-routing'
import { useWindowWidth } from '@/components/right-sidebar/layout/use-window-width'
import { useBotPanelMemory } from '@/components/bots/use-bot-panel-memory'
import { usePluginViewCaptureStore } from '@/store/plugins/capture/plugin-view-capture'
import { selectWorktreeCreationSurfaceShown } from '@/lib/workspace/creation/worktree-creation-surface'
import { useSharedBotPendingBot } from '@/lib/shared-bot-pending-open'
import { RightSidebarPendingBotChats } from '@/components/right-sidebar/RightSidebarPendingBotChats'
import { RetainedPluginPanels } from '@/components/right-sidebar/plugin-panels/RetainedPluginPanels'
import { shownPluginPanelTab } from '@/components/right-sidebar/plugin-panels/plugin-panel-retention'
import { useCancelVaultSearchFocusOnPress } from '@/components/right-sidebar/ai-vault/use-cancel-vault-search-focus-on-press'
import {
  clampThreadDockWidth,
  useThreadDockContext
} from '@/features/thread-workspace/thread-dock-layout'
import { useThreadDock } from '@/features/thread-workspace/thread-dock-store'
import {
  handleThreadDockEscape,
  threadDockActivityTabId,
  threadDockOwnTab,
  ThreadDockBody,
  ThreadDockTabs
} from '@/features/thread-workspace/ThreadDockTabs'

function RightSidebarInner(): React.JSX.Element {
  const t = useTranslate()
  const threadDock = useThreadDockContext()
  const dockState = useThreadDock(threadDock?.paneKey ?? null)
  const dockOwnTab = threadDock ? threadDockOwnTab(dockState?.tab) : null
  useUiLanguageRevision()
  useBotPanelMemory()
  const hasDesktopWindowChrome = shouldRenderDesktopWindowChrome({
    platform: getRendererAppPlatform(),
    isWebClient: isPairedWebClientWindow()
  })
  const rightSidebarOpen = useAppStore((s) => s.rightSidebarOpen)
  const rightSidebarTab = useAppStore((s) => s.rightSidebarTab)
  const routeRequestId = useAppStore((s) => s.rightSidebarRouteRequestId)
  const routeFocusesVaultSearch = useAppStore((s) => s.rightSidebarRouteFocusesVaultSearch)
  const settingsFocusRequested = useAppStore((s) => s.aiVaultSearchFocusRequested)
  const lastRouteRequestId = useRef(routeRequestId)
  const [focusVaultSearch, setFocusVaultSearch] = useState(false)
  const userRightSidebarWidth = useAppStore((s) => s.rightSidebarWidth)
  const captureWidth = usePluginViewCaptureStore((s) => s.panelWidth)
  const rightSidebarWidth = captureWidth ?? userRightSidebarWidth
  const setRightSidebarWidth = useAppStore((s) => s.setRightSidebarWidth)
  const creatingWorktree = useAppStore(selectWorktreeCreationSurfaceShown)
  const pendingBot = useSharedBotPendingBot()
  const checksStatus = useAppStore((s) =>
    s.rightSidebarOpen && !creatingWorktree ? getActiveChecksStatus(s) : null
  )
  const preferredActivityBarPosition = useAppStore((s) => s.activityBarPosition)
  const activityBarPosition = threadDock ? 'top' : preferredActivityBarPosition
  const setActivityBarPosition = useAppStore((s) => s.setActivityBarPosition)
  const [topActivityStripWidth, setTopActivityStripWidth] = useState<number | null>(null)
  const {
    visibleItems: availableItems,
    activeFolderWorkspaceKey,
    pluginSystemEnabled,
    pluginFetchStatus,
    installedPluginTabKeys,
    isBotPage
  } = useRightSidebarActivityItems({ rightSidebarOpen })
  const { effectiveTab, selectActivityTab } = useRightSidebarTabRouting({
    visibleItems: availableItems,
    activeFolderWorkspaceKey,
    pluginSystemEnabled,
    pluginFetchStatus,
    installedPluginTabKeys,
    isBotPage
  })

  const { order, botOrder, hidden } = useAppStore(
    useShallow((s) => ({
      order: s.activityBarOrder,
      botOrder: s.activityBarBotOrder,
      hidden: s.activityBarHidden
    }))
  )
  const setOrder = useAppStore((s) => s.setActivityBarOrder)
  const setBotOrder = useAppStore((s) => s.setActivityBarBotOrder)
  const orderedItems = useMemo(
    () =>
      arrangeActivityItems(availableItems, activityOrderForPage({ order, botOrder }, isBotPage)),
    [availableItems, order, botOrder, isBotPage]
  )
  const visibleItems = useMemo(
    () => orderedItems.filter((item) => !hidden.includes(item.id) || !item.pluginKey),
    [orderedItems, hidden]
  )
  const activeActivityTab = dockOwnTab ? threadDockActivityTabId(dockOwnTab) : effectiveTab
  const hiddenActiveItem = orderedItems.find(
    (item) => item.id === activeActivityTab && hidden.includes(item.id) && item.pluginKey
  )
  const sensors = useSensors(useSensor(PointerSensor, { activationConstraint: { distance: 5 } }))
  useEffect(() => cancelActivityBarFocusHandoff, [])

  useEffect(() => {
    if (lastRouteRequestId.current === routeRequestId) {
      if (!rightSidebarOpen || dockOwnTab || creatingWorktree || effectiveTab !== 'vault') {
        setFocusVaultSearch(false)
      }
      return
    }
    lastRouteRequestId.current = routeRequestId
    setFocusVaultSearch(
      routeFocusesVaultSearch &&
        rightSidebarOpen &&
        !dockOwnTab &&
        !creatingWorktree &&
        rightSidebarTab === 'vault' &&
        effectiveTab === 'vault' &&
        !settingsFocusRequested
    )
  }, [
    routeRequestId,
    rightSidebarOpen,
    dockOwnTab,
    rightSidebarTab,
    effectiveTab,
    creatingWorktree,
    settingsFocusRequested,
    routeFocusesVaultSearch
  ])

  useCancelVaultSearchFocusOnPress(focusVaultSearch, setFocusVaultSearch)

  const activityBarSideWidth = activityBarPosition === 'side' ? ACTIVITY_BAR_SIDE_WIDTH : 0
  const windowWidth = useWindowWidth()
  const maxWidth =
    threadDock?.placement.maxWidth ??
    computeMaxRightSidebarPanelWidth(windowWidth, activityBarSideWidth)
  const renderedRightSidebarWidth = threadDock
    ? clampThreadDockWidth(rightSidebarWidth, threadDock.placement)
    : clampRightSidebarPanelWidth(rightSidebarWidth, windowWidth, activityBarSideWidth)
  const { containerRef, isResizing, onResizeStart } = useSidebarResize<HTMLDivElement>({
    isOpen: rightSidebarOpen,
    width: renderedRightSidebarWidth,
    minWidth: threadDock?.placement.minWidth ?? RIGHT_SIDEBAR_MIN_WIDTH,
    maxWidth,
    deltaSign: -1,
    renderedExtraWidth: activityBarSideWidth,
    setWidth: setRightSidebarWidth
  })
  const topActivityStripRef = useMeasuredWidth(setTopActivityStripWidth)
  const resizeHandleRef = useRef<HTMLDivElement | null>(null)
  const seamBand = useRightSidebarSeamBand({
    enabled: rightSidebarOpen,
    containerRef,
    handleRef: resizeHandleRef,
    startResize: onResizeStart
  })
  const gutterHoverOwnerRef = useRef<HTMLElement | null>(null)
  const onResizeStartRef = useRef(onResizeStart)
  useLayoutEffect(() => {
    onResizeStartRef.current = onResizeStart
  })
  const gutterResize = useMemo(
    () => ({
      startResize: (event: React.MouseEvent) => onResizeStartRef.current(event),
      containerRef,
      handleRef: resizeHandleRef,
      hoverOwnerRef: gutterHoverOwnerRef
    }),
    [containerRef]
  )

  const showsPanels = rightSidebarOpen && !dockOwnTab && !creatingWorktree && !pendingBot
  const shownPluginPanel = shownPluginPanelTab(showsPanels, effectiveTab)
  const panelContent =
    rightSidebarOpen && !dockOwnTab ? (
      <div className="flex flex-col flex-1 min-h-0 overflow-hidden scrollbar-sleek-parent">
        {pendingBot ? (
          <RightSidebarPendingBotChats bot={pendingBot} />
        ) : creatingWorktree ? (
          <div className="flex flex-1 items-center justify-center px-4 text-center text-[11px] text-muted-foreground">
            {t(
              'auto.components.right.sidebar.index.creatingWorkspace',
              'Available when the workspace is ready'
            )}
          </div>
        ) : (
          <RightSidebarGutterResizeProvider value={gutterResize}>
            <RightSidebarPanelContent
              effectiveTab={effectiveTab}
              rightSidebarOpen={rightSidebarOpen}
              focusVaultSearch={focusVaultSearch}
              onVaultSearchFocusHandled={() => setFocusVaultSearch(false)}
            />
          </RightSidebarGutterResizeProvider>
        )}
      </div>
    ) : null

  const topActivityLayout = useMemo(
    () =>
      getTopActivityBarLayout(
        visibleItems,
        topActivityStripWidth,
        activeActivityTab,
        hasDesktopWindowChrome && !threadDock
          ? RIGHT_SIDEBAR_WINDOWS_TOP_ACTIVITY_STRIP_PADDING
          : RIGHT_SIDEBAR_TOP_ACTIVITY_STRIP_PADDING,
        measureTabTitle,
        Boolean(hiddenActiveItem)
      ),
    [
      visibleItems,
      topActivityStripWidth,
      activeActivityTab,
      hasDesktopWindowChrome,
      threadDock,
      hiddenActiveItem
    ]
  )

  const closeButton = rightSidebarOpen && !threadDock ? <RightSidebarCloseButton /> : null

  return (
    <DndContext
      sensors={sensors}
      collisionDetection={closestCenter}
      modifiers={[
        (args) => ({ ...args.transform, ...(activityBarPosition === 'top' ? { y: 0 } : { x: 0 }) })
      ]}
      accessibility={{ announcements: activityBarDragAnnouncements(orderedItems, t) }}
      onDragEnd={({ active, over }) => {
        if (!over || active.id === over.id) {
          return
        }
        const strip = activityBarPosition === 'top' ? topActivityLayout.visibleItems : visibleItems
        const next = moveStripActivity(
          visibleItems.map((item) => item.id),
          new Set(strip.map((item) => item.id)),
          String(active.id),
          String(over.id)
        )
        if (next) {
          const orders = reorderActivityOrders({ order, botOrder }, isBotPage, next)
          if (isBotPage) {
            setBotOrder(orders.botOrder)
          } else {
            setOrder(orders.order)
          }
        }
      }}
    >
      <div
        ref={containerRef}
        onKeyDown={
          threadDock ? (event) => handleThreadDockEscape(event, threadDock.paneKey) : undefined
        }
        className={cn(
          'relative flex-shrink-0 flex flex-row',
          rightSidebarOpen ? 'overflow-visible' : 'overflow-hidden'
        )}
      >
        <div
          className={cn(
            'flex flex-col flex-1 min-w-0 overflow-hidden',
            threadDock?.placement.kind === 'overlay' ? 'bg-transparent' : 'bg-sidebar',
            threadDock && 'rounded-[12px]'
          )}
          {...seamBand}
          style={{
            borderLeft: rightSidebarOpen ? '1px solid var(--sidebar-border)' : 'none'
          }}
        >
          {activityBarPosition === 'top' ? (
            <RightSidebarTopActivityBar
              hasDesktopWindowChrome={hasDesktopWindowChrome}
              topActivityStripRef={topActivityStripRef}
              topActivityLayout={topActivityLayout}
              effectiveTab={activeActivityTab}
              onSelectTab={selectActivityTab}
              checksStatus={checksStatus}
              closeButton={closeButton}
              activityBarPosition={activityBarPosition}
              onChangeActivityBarPosition={setActivityBarPosition}
              arrangementItems={orderedItems}
              hiddenActiveItem={hiddenActiveItem}
              isBotPage={isBotPage}
              dockTabs={
                threadDock && rightSidebarOpen ? (
                  <ThreadDockTabs paneKey={threadDock.paneKey} tab={dockOwnTab} />
                ) : undefined
              }
            />
          ) : (
            <div className="flex h-(--app-header-height) min-h-(--app-header-height) items-center justify-between border-b border-border px-3 right-sidebar-header-side-inset right-sidebar-header-drag">
              <span className="min-w-0 truncate text-[11px] font-semibold uppercase tracking-wider text-foreground">
                {orderedItems.find((item) => item.id === effectiveTab)?.title ?? ''}
              </span>
              <TooltipProvider>
                <div className="flex items-center">{closeButton}</div>
              </TooltipProvider>
            </div>
          )}

          {shownPluginPanel ? null : panelContent}
          <RetainedPluginPanels shownTabKey={shownPluginPanel} />
          {threadDock && rightSidebarOpen && dockOwnTab ? (
            <ThreadDockBody paneKey={threadDock.paneKey} tab={dockOwnTab} />
          ) : null}
        </div>

        {rightSidebarOpen ? (
          <div
            ref={resizeHandleRef}
            data-thread-dock-resize={threadDock ? '' : undefined}
            role={threadDock ? 'separator' : undefined}
            aria-orientation={threadDock ? 'vertical' : undefined}
            aria-label={
              threadDock ? t('overrides.threadPane.resize', 'Resize right dock') : undefined
            }
            className={cn(
              'panel-drag-handle is-vertical absolute top-0 z-20 h-full cursor-col-resize',
              threadDock ? '-left-3 w-3' : 'is-edge-left left-0 w-1',
              isResizing && 'is-dragging'
            )}
            onMouseDown={onResizeStart}
          >
            <PanelDragHandleBand />
          </div>
        ) : null}

        {activityBarPosition === 'side' && (
          <RightSidebarSideActivityBar
            visibleItems={visibleItems}
            arrangementItems={orderedItems}
            effectiveTab={effectiveTab}
            onSelectTab={selectActivityTab}
            checksStatus={checksStatus}
            hiddenActiveItem={hiddenActiveItem}
            onChangeActivityBarPosition={setActivityBarPosition}
            isBotPage={isBotPage}
          />
        )}
      </div>
    </DndContext>
  )
}

const RightSidebar = React.memo(RightSidebarInner)
export default RightSidebar
