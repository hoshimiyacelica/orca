import { useCallback, useEffect, useMemo, useState } from 'react'
import { ChevronLeft, Plus, SquareTerminal } from 'lucide-react'
import {
  ActivityBarButton,
  type ActivityBarItem
} from '@/components/right-sidebar/activity-bar/activity-bar-buttons'
import { Button } from '@/components/ui/button'
import { ROW_HIGHLIGHT_CLASS } from '@/components/ui/flat-surface-classes'
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip'
import { useTranslate } from '@/i18n/use-translate'
import { cn } from '@/lib/class-names'
import { useAppStore } from '@/store/index'
import { useLiveTerminalTabTitle } from '@/store/keyed-subscriptions/use-keyed-store-hooks'
import { ThreadDiffNote } from '@/features/thread-workspace/ThreadDiffList'
import {
  openThreadDock,
  selectThreadTerminal,
  useThreadDock
} from '@/features/thread-workspace/thread-dock-store'
import {
  createThreadTerminal,
  useThreadTerminalRows,
  type ThreadTerminalRow
} from '@/features/thread-workspace/thread-terminal-source'
import { useThreadTerminalPortal } from '@/features/thread-workspace/thread-terminal-portal'
import '@/i18n/ja-overrides-catalog'

export const THREAD_TERMINAL_TAB_ID = 'plugin:orca.thread-terminal'

const rowFocusAfterBack = new Map<string, string>()
const shownTerminalByPaneKey = new Map<string, string>()
const focusOnShowByPaneKey = new Map<string, string>()

export function leaveShownThreadTerminal(paneKey: string): boolean {
  const tabId = shownTerminalByPaneKey.get(paneKey)
  if (tabId === undefined) {
    return false
  }
  rowFocusAfterBack.set(paneKey, tabId)
  focusOnShowByPaneKey.delete(paneKey)
  selectThreadTerminal(paneKey, null)
  return true
}

function showThreadTerminal(paneKey: string, worktreeId: string, tabId: string): void {
  focusOnShowByPaneKey.set(paneKey, tabId)
  selectThreadTerminal(paneKey, { worktreeId, tabId })
}

function focusTerminalWhenMounted(slot: HTMLElement): () => void {
  const focusHelper = (): boolean => {
    const helper = slot.querySelector<HTMLElement>('.xterm-helper-textarea')
    helper?.focus()
    return helper !== null
  }
  if (focusHelper()) {
    return () => {}
  }
  const observer = new MutationObserver(() => {
    if (focusHelper()) {
      observer.disconnect()
    }
  })
  observer.observe(slot, { childList: true, subtree: true })
  return () => observer.disconnect()
}

function useDockTerminalFocus(paneKey: string, tabId: string, slot: HTMLElement | null): boolean {
  const [focusOnShow] = useState(() => focusOnShowByPaneKey.get(paneKey) === tabId)
  const [active, setActive] = useState(focusOnShow)
  useEffect(() => {
    if (focusOnShowByPaneKey.get(paneKey) === tabId) {
      focusOnShowByPaneKey.delete(paneKey)
    }
  }, [paneKey, tabId])
  useEffect(() => {
    if (!slot) {
      return
    }
    const activate = (): void => setActive(true)
    slot.addEventListener('focusin', activate)
    const stopFocusing = focusOnShow ? focusTerminalWhenMounted(slot) : null
    return () => {
      slot.removeEventListener('focusin', activate)
      stopFocusing?.()
    }
  }, [slot, focusOnShow])
  return active
}

export function ThreadTerminalTab({
  paneKey,
  active
}: {
  paneKey: string
  active: boolean
}): React.JSX.Element {
  const t = useTranslate()
  const title = t('overrides.threadPane.terminalTab', 'Terminal')
  const item = useMemo<ActivityBarItem>(
    () => ({ id: THREAD_TERMINAL_TAB_ID, icon: SquareTerminal, title, shortcut: '' }),
    [title]
  )
  return (
    <ActivityBarButton
      item={item}
      layout="top"
      active={active}
      onClick={() => openThreadDock(paneKey, 'terminal')}
    />
  )
}

function useTerminalLabel(row: ThreadTerminalRow): string {
  const liveTitle = useLiveTerminalTabTitle(row.tab.id, row.tab.title)
  return row.tab.customTitle ?? liveTitle
}

function ThreadTerminalRowButton({
  paneKey,
  row
}: {
  paneKey: string
  row: ThreadTerminalRow
}): React.JSX.Element {
  const label = useTerminalLabel(row)
  const focusReturned = useCallback(
    (element: HTMLButtonElement | null) => {
      if (element && rowFocusAfterBack.get(paneKey) === row.tab.id) {
        rowFocusAfterBack.delete(paneKey)
        element.focus()
      }
    },
    [paneKey, row.tab.id]
  )
  return (
    <button
      ref={focusReturned}
      type="button"
      className={cn(
        'flex h-8 w-full min-w-0 items-center gap-2 rounded-[8px] px-2 text-left text-[13px] leading-[18px] outline-none focus-visible:ring-2 focus-visible:ring-ring',
        ROW_HIGHLIGHT_CLASS
      )}
      onClick={() => showThreadTerminal(paneKey, row.worktreeId, row.tab.id)}
    >
      <SquareTerminal className="size-3.5 shrink-0 text-muted-foreground" />
      <span className="min-w-0 flex-1 truncate text-foreground">{label}</span>
    </button>
  )
}

function useNewThreadTerminal(paneKey: string, worktreeId: string): () => void {
  return useCallback(() => {
    void createThreadTerminal(worktreeId).then((tabId) => {
      if (tabId !== null) {
        showThreadTerminal(paneKey, worktreeId, tabId)
      }
    })
  }, [paneKey, worktreeId])
}

function ThreadTerminalList({
  paneKey,
  worktreeId,
  rows
}: {
  paneKey: string
  worktreeId: string
  rows: readonly ThreadTerminalRow[]
}): React.JSX.Element {
  const t = useTranslate()
  const createTerminal = useNewThreadTerminal(paneKey, worktreeId)
  return (
    <div className="flex min-h-0 flex-1 flex-col gap-px overflow-y-auto p-2 scrollbar-sleek">
      {rows.length === 0 ? (
        <ThreadDiffNote
          text={t('overrides.threadPane.noTerminals', 'This workspace has no terminals.')}
        />
      ) : (
        <ul className="flex flex-col gap-px">
          {rows.map((row) => (
            <li key={row.tab.id}>
              <ThreadTerminalRowButton paneKey={paneKey} row={row} />
            </li>
          ))}
        </ul>
      )}
      <button
        type="button"
        className={cn(
          'flex h-8 w-full min-w-0 items-center gap-2 rounded-[8px] px-2 text-left text-[13px] leading-[18px] text-muted-foreground outline-none focus-visible:ring-2 focus-visible:ring-ring',
          ROW_HIGHLIGHT_CLASS
        )}
        onClick={createTerminal}
      >
        <Plus className="size-3.5 shrink-0" />
        <span className="min-w-0 flex-1 truncate">
          {t('overrides.threadPane.newTerminal', 'New terminal')}
        </span>
      </button>
    </div>
  )
}

function ThreadTerminalView({
  paneKey,
  row
}: {
  paneKey: string
  row: ThreadTerminalRow
}): React.JSX.Element {
  const t = useTranslate()
  const label = useTerminalLabel(row)
  const [target, setTarget] = useState<HTMLDivElement | null>(null)
  const active = useDockTerminalFocus(paneKey, row.tab.id, target)
  const createTerminal = useNewThreadTerminal(paneKey, row.worktreeId)
  useThreadTerminalPortal(target, row, active)
  useEffect(() => {
    shownTerminalByPaneKey.set(paneKey, row.tab.id)
    return () => {
      if (shownTerminalByPaneKey.get(paneKey) === row.tab.id) {
        shownTerminalByPaneKey.delete(paneKey)
      }
    }
  }, [paneKey, row.tab.id])
  const backLabel = t('overrides.threadPane.terminalBack', 'Back to terminals')
  const newLabel = t('overrides.threadPane.newTerminal', 'New terminal')
  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <TooltipProvider>
        <div className="flex h-10 shrink-0 items-center gap-1.5 px-2">
          <Tooltip>
            <TooltipTrigger asChild>
              <Button
                variant="ghost"
                size="icon-xs"
                aria-label={backLabel}
                onClick={() => leaveShownThreadTerminal(paneKey)}
              >
                <ChevronLeft className="size-3.5" />
              </Button>
            </TooltipTrigger>
            <TooltipContent>{backLabel}</TooltipContent>
          </Tooltip>
          <SquareTerminal className="size-3.5 shrink-0 text-muted-foreground" />
          <span className="min-w-0 flex-1 truncate text-[13px] leading-[18px] text-foreground">
            {label}
          </span>
          <Tooltip>
            <TooltipTrigger asChild>
              <Button variant="ghost" size="icon-xs" aria-label={newLabel} onClick={createTerminal}>
                <Plus className="size-3.5" />
              </Button>
            </TooltipTrigger>
            <TooltipContent>{newLabel}</TooltipContent>
          </Tooltip>
        </div>
      </TooltipProvider>
      <div className="relative mx-2 mb-2 min-h-0 flex-1 overflow-hidden rounded-[8px]">
        <div
          ref={setTarget}
          className="absolute inset-0 min-h-0 min-w-0"
          data-thread-terminal-slot=""
        />
        {row.leafPaneKey === null ? (
          <ThreadDiffNote
            text={t('overrides.threadPane.terminalStarting', 'Starting the terminal…')}
          />
        ) : null}
      </div>
    </div>
  )
}

export function ThreadTerminalPanel({ paneKey }: { paneKey: string }): React.JSX.Element {
  const t = useTranslate()
  const worktreeId = useAppStore((state) => state.activeWorktreeId)
  const rows = useThreadTerminalRows(worktreeId)
  const selection = useThreadDock(paneKey)?.selection.terminal ?? null
  if (worktreeId === null) {
    return (
      <div className="p-2">
        <ThreadDiffNote
          text={t('overrides.threadPane.noTerminals', 'This workspace has no terminals.')}
        />
      </div>
    )
  }
  const shown =
    selection === null
      ? null
      : (rows.find(
          (row) => row.worktreeId === selection.worktreeId && row.tab.id === selection.tabId
        ) ?? null)
  return shown ? (
    <ThreadTerminalView key={shown.tab.id} paneKey={paneKey} row={shown} />
  ) : (
    <ThreadTerminalList paneKey={paneKey} worktreeId={worktreeId} rows={rows} />
  )
}
