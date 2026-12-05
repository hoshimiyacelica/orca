import { Minimize2, MoreHorizontal, Search, UsersRound } from 'lucide-react'
import { selectActiveChatThreadPaneKey } from '@/features/thread-workspace/active-chat-thread'
import { toggleThreadDockTab, useThreadDock } from '@/features/thread-workspace/thread-dock-store'
import { useThreadSubagentRows } from '@/features/thread-workspace/use-thread-subagent-rows'
import { THREAD_DOCK_TOGGLE_ID } from '@/features/thread-workspace/ThreadSubagentPanel'
import { SidebarToggleIcon } from '@/components/icons/SidebarToggleIcon'
import { ActivityTitlebarControls } from '@/components/activity/ActivityTitlebarControls'
import { useBotForWorkspace } from '@/components/bots/bot-workspace'
import { useBotNeedsYouCount, useBotNow } from '@/components/bots/use-bot-now'
import { BAR_ICON_BUTTON_CLASS } from '@/components/ui/flat-surface-classes'
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip'
import { TOGGLE_TERMINAL_PANE_EXPAND_EVENT } from '@/constants/terminal'
import { useTranslate } from '@/i18n/use-translate'
import { keepPaneFocusPressProps } from '@/lib/overlay-interaction/focus-keeping-press'
import { useShortcutLabel } from '@/lib/keyboard/useShortcutLabel'
import { useAppStore } from '@/store/index'
import { selectActiveTerminalChromeState } from '@/app-shell/chrome/active-terminal-chrome-selector'
import { hasCustomTitleBar, hasMacTrafficLights } from '@/app-shell/chrome/app-window-chrome'
import type { AppChromeLayout } from '@/app-shell/chrome/use-app-chrome-layout'
import { ShellBreadcrumb } from '@/app-shell/shell-header/ShellBreadcrumb'
import '@/i18n/ja-overrides-catalog'

function ShellBarIconButton(props: {
  label: string
  tooltip?: string
  onClick: () => void
  disabled?: boolean
  pressed?: boolean
  className?: string
  id?: string
  children: React.ReactNode
}): React.JSX.Element {
  return (
    <Tooltip>
      <TooltipTrigger asChild>
        <button
          type="button"
          id={props.id}
          className={`${BAR_ICON_BUTTON_CLASS} ${props.className ?? ''}`}
          aria-label={props.label}
          aria-pressed={props.pressed}
          disabled={props.disabled}
          onClick={props.onClick}
          {...keepPaneFocusPressProps}
        >
          {props.children}
        </button>
      </TooltipTrigger>
      <TooltipContent side="bottom" sideOffset={6}>
        {props.tooltip ?? props.label}
      </TooltipContent>
    </Tooltip>
  )
}

function ShellWindowLead({ isFullScreen }: { isFullScreen: boolean }): React.JSX.Element {
  const t = useTranslate()
  if (hasMacTrafficLights && !isFullScreen) {
    return <div className="titlebar-traffic-light-pad" />
  }
  if (hasCustomTitleBar) {
    return (
      <>
        <div className="w-3 shrink-0" />
        <ShellBarIconButton
          label={t('auto.App.8b0b8eb54f', 'Application menu')}
          onClick={() => window.api.ui.popupMenu()}
        >
          <MoreHorizontal size={14} />
        </ShellBarIconButton>
      </>
    )
  }
  return <div className="w-3 shrink-0" />
}

function LeftSidebarToggle(): React.JSX.Element {
  const t = useTranslate()
  const toggleSidebar = useAppStore((s) => s.toggleSidebar)
  const shortcutLabel = useShortcutLabel('sidebar.left.toggle')
  return (
    <ShellBarIconButton
      label={t('auto.App.e4b9e7dff7', 'Toggle sidebar')}
      tooltip={t('auto.App.ce37cf5279', 'Toggle sidebar ({{value0}})', { value0: shortcutLabel })}
      onClick={toggleSidebar}
    >
      <SidebarToggleIcon side="left" size={16} />
    </ShellBarIconButton>
  )
}

function SubagentButton({ paneKey }: { paneKey: string }): React.JSX.Element | null {
  const t = useTranslate()
  const { rows, running } = useThreadSubagentRows(paneKey)
  const pane = useThreadDock(paneKey)
  const open = useAppStore((s) => s.rightSidebarOpen)
  if (rows.length === 0) {
    return null
  }
  const label =
    running > 0
      ? t('overrides.threadPane.subagentsRunning', 'Subagents · {{count}} running', {
          count: running
        })
      : t('overrides.threadPane.subagents', 'Subagents')
  return (
    <ShellBarIconButton
      className="relative"
      label={label}
      pressed={open && pane?.tab === 'subagent'}
      onClick={() => toggleThreadDockTab(paneKey, 'subagent')}
    >
      <UsersRound size={14} />
      {running > 0 ? (
        <span
          aria-hidden
          data-thread-subagent-badge=""
          className="absolute -right-0.5 -top-1 flex h-3.5 min-w-3.5 items-center justify-center rounded-full bg-secondary px-1 text-3xs font-semibold leading-none text-foreground tabular-nums ring-2 ring-background"
        >
          {running > 99 ? '99+' : running}
        </span>
      ) : null}
    </ShellBarIconButton>
  )
}

function RightSidebarButton({
  threadPaneKey
}: {
  threadPaneKey: string | null
}): React.JSX.Element {
  const t = useTranslate()
  const toggleRightSidebar = useAppStore((s) => s.toggleRightSidebar)
  const shortcutLabel = useShortcutLabel('sidebar.right.toggle')
  const open = useAppStore((s) => s.rightSidebarOpen)
  const bot = useBotForWorkspace(useAppStore((s) => s.activeWorktreeId))
  const shown = open ? null : bot
  const needsYou = useBotNeedsYouCount(shown, useBotNow(shown))
  const needsYouLabel =
    needsYou > 0
      ? t('bots.panel.showNeedYou', 'Show panel · {{count}} need you', {
          count: needsYou,
          defaultValue_one: 'Show panel · {{count}} needs you'
        })
      : null
  const label =
    threadPaneKey === null
      ? t('auto.App.9e0b441a91', 'Toggle right sidebar')
      : t('overrides.threadPane.toggle', 'Toggle right dock')
  return (
    <ShellBarIconButton
      className="relative"
      pressed={open}
      id={threadPaneKey === null ? undefined : THREAD_DOCK_TOGGLE_ID}
      label={needsYouLabel ?? label}
      tooltip={needsYouLabel ?? `${label} (${shortcutLabel})`}
      onClick={toggleRightSidebar}
    >
      <SidebarToggleIcon side="right" size={16} />
      {needsYouLabel ? (
        <span
          aria-hidden
          className="absolute -right-0.5 -top-1 flex h-3.5 min-w-3.5 items-center justify-center rounded-full bg-agent-question px-1 text-3xs font-semibold leading-none text-primary-foreground tabular-nums ring-2 ring-background"
        >
          {needsYou}
        </span>
      ) : null}
    </ShellBarIconButton>
  )
}

function PaletteButton(): React.JSX.Element {
  const t = useTranslate()
  const openModal = useAppStore((s) => s.openModal)
  const shortcutLabel = useShortcutLabel('worktree.palette')
  const label = t('auto.components.sidebar.SidebarNav.80611a8b10', 'Search')
  return (
    <ShellBarIconButton
      label={label}
      tooltip={`${label} (${shortcutLabel})`}
      onClick={() => openModal('worktree-palette')}
    >
      <Search size={14} />
    </ShellBarIconButton>
  )
}

function CollapsePaneButton({ canExpand }: { canExpand: boolean }): React.JSX.Element {
  const t = useTranslate()
  const collapse = (): void => {
    const { effectiveActiveTabId } = selectActiveTerminalChromeState(useAppStore.getState())
    if (!effectiveActiveTabId) {
      return
    }
    window.dispatchEvent(
      new CustomEvent(TOGGLE_TERMINAL_PANE_EXPAND_EVENT, {
        detail: { tabId: effectiveActiveTabId }
      })
    )
  }
  return (
    <ShellBarIconButton
      label={t('auto.App.c1cf0b0e4a', 'Collapse pane')}
      onClick={collapse}
      disabled={!canExpand}
    >
      <Minimize2 size={14} />
    </ShellBarIconButton>
  )
}

export function ShellHeader({ layout }: { layout: AppChromeLayout }): React.JSX.Element {
  const threadPaneKey = useAppStore(selectActiveChatThreadPaneKey)
  return (
    <div
      data-shell-header=""
      className="flex h-(--shell-header-height) shrink-0 items-center gap-1"
    >
      <ShellWindowLead isFullScreen={layout.isFullScreen} />
      {layout.showSidebar ? <LeftSidebarToggle /> : null}
      {layout.activeView === 'activity' ? (
        <ActivityTitlebarControls />
      ) : (
        <>
          <ShellBreadcrumb layout={layout} />
          <div className="min-w-0 flex-1 self-stretch" />
        </>
      )}
      {layout.showTitlebarExpandButton ? (
        <CollapsePaneButton canExpand={layout.activeTabCanExpand} />
      ) : null}
      <PaletteButton />
      {threadPaneKey !== null ? <SubagentButton paneKey={threadPaneKey} /> : null}
      {layout.showRightSidebarControls ? (
        <RightSidebarButton threadPaneKey={threadPaneKey} />
      ) : null}
      {hasCustomTitleBar ? (
        <div className="w-(--window-controls-width) shrink-0" />
      ) : (
        <div className="w-3 shrink-0" />
      )}
    </div>
  )
}
