import { useEffect, useMemo, useState } from 'react'
import type React from 'react'
import { X } from 'lucide-react'
import { CommandDialog, CommandInput, CommandList } from '@/components/ui/command'
import { TooltipProvider } from '@/components/ui/tooltip'
import PaletteFilterMenu from '@/components/cmd-j/PaletteFilterMenu'
import PaletteFilterChips from '@/components/cmd-j/PaletteFilterChips'
import { PaletteLiveStatusProvider } from '@/components/cmd-j/palette-live-status'
import { getPaletteFilterSelectionCount } from '@/components/cmd-j/palette-filter'
import { useTranslate } from '@/i18n/use-translate'
import { isCommandInputCaretKey } from '@/lib/keyboard/command-input-caret-keys'
import { WorkspaceEmojiSuggestionPopover } from '@/components/workspace-emoji/WorkspaceEmojiSuggestionPopover'
import { WorktreeJumpPaletteTaskSearchStatus } from '@/components/worktree-jump/tasks/worktree-jump-palette-task-search-status'
import type { WorktreeJumpPaletteController } from '@/components/worktree-jump/use-worktree-jump-palette-controller'
import { WorktreeJumpPaletteEntry } from '@/components/worktree-jump/rows/worktree-jump-palette-entry'
import { WorktreeJumpPaletteLoadingSkeleton } from '@/components/worktree-jump/rows/worktree-jump-palette-loading-skeleton'
import { PaletteState } from '@/components/worktree-jump/rows/worktree-jump-palette-row-content'
import { usePaletteKeyboardSelectionReveal } from '@/components/worktree-jump/selection/use-palette-keyboard-selection-reveal'
import {
  getWorktreeJumpPaletteEmptyState,
  getWorktreeJumpPaletteResultCount
} from '@/components/worktree-jump/results/worktree-jump-palette-empty-state'
import { CONTROL_HEIGHT } from '@/components/ui/flat-surface-classes'
import {
  activePaletteRenderKey,
  countPaletteScopes,
  filterPaletteEntriesByScope,
  isEmptyQueryRenderKey,
  localPaletteSelectionFor,
  nextPaletteScope,
  paletteEnterAction,
  paletteScopeAfterVisibilityChange,
  type LocalPaletteSelection,
  type PaletteScope
} from '@/components/worktree-jump/palette-scope'
import { setPaletteActiveScope } from '@/components/worktree-jump/palette-active-scope'
import { PaletteFooter, PaletteScopeRow } from '@/components/worktree-jump/palette-chrome'
import { usePaletteEntries } from '@/components/worktree-jump/use-palette-entries'
import '@/i18n/ja-overrides-catalog'

const RESULT_KEYS = new Set(['Enter', 'ArrowDown', 'ArrowUp', 'Home', 'End', 'PageDown', 'PageUp'])
const MOVE_KEYS = new Set(['ArrowDown', 'ArrowUp', 'Home', 'End', 'PageDown', 'PageUp'])

export function WorktreeJumpPaletteSurface({
  controller,
  resultsReady,
  revealResultsNow
}: {
  controller: WorktreeJumpPaletteController
  resultsReady: boolean
  revealResultsNow: () => void
}): React.JSX.Element {
  const t = useTranslate()
  const [scope, setScope] = useState<PaletteScope>('all')
  const [wasVisible, setWasVisible] = useState(controller.visible)
  const [localSelection, setLocalSelection] = useState<LocalPaletteSelection | null>(null)
  if (wasVisible !== controller.visible) {
    setWasVisible(controller.visible)
    setScope(paletteScopeAfterVisibilityChange(wasVisible, controller.visible, scope))
    setLocalSelection(null)
  }
  useEffect(() => {
    setPaletteActiveScope(controller.visible ? scope : 'all')
    return () => setPaletteActiveScope('all')
  }, [controller.visible, scope])
  const rendered = usePaletteEntries(controller)
  const counts = useMemo(() => countPaletteScopes(rendered), [rendered])
  const visibleEntries = useMemo(
    () => filterPaletteEntriesByScope(rendered, scope),
    [rendered, scope]
  )
  const selectedKey = activePaletteRenderKey(
    visibleEntries,
    controller.commandSelectedItemId,
    localSelection
  )
  const selectedEntry = visibleEntries.find(({ renderKey }) => renderKey === selectedKey)?.entry
  const selectedTask = selectedEntry?.type === 'task' ? selectedEntry : undefined
  const isMac = navigator.userAgent.includes('Mac')
  const modKey = isMac ? '⌘' : 'Ctrl'
  const emptyState = getWorktreeJumpPaletteEmptyState(controller, t)
  const resultCount = getWorktreeJumpPaletteResultCount(controller)
  const showLoadingSkeleton =
    !resultsReady ||
    (controller.isLoading &&
      controller.selectableItems.length === 0 &&
      !controller.showCreateAction)
  const awaitingTaskResults = resultCount === 0 && controller.taskSearchPending
  const keyboardSelectionReveal = usePaletteKeyboardSelectionReveal(controller.listRef, selectedKey)
  const { scoped, botsEnabled } = controller.botScope
  const hasQueryText = controller.query.trim() !== ''
  const visibleCount = scope === 'all' ? counts.all : counts[scope]
  const noVisibleResults = visibleCount === 0 && !(scope === 'all' && controller.showCreateAction)
  const scopeHintId = 'worktree-jump-palette-bot-scope-hint'
  const placeholder = scoped
    ? t('bots.palette.scopedPlaceholder', 'Search bots...')
    : t('auto.components.WorktreeJumpPalette.4ee378034d', 'Jump to...')
  const noMatchTitle = hasQueryText
    ? t(
        'overrides.palette.noMatch',
        'Nothing matches "{{query}}". Search by title, project, or branch.',
        { query: controller.query.trim() }
      )
    : t('overrides.palette.emptyScope', 'Nothing to show here.')

  const paletteDialog = (
    <CommandDialog
      open={controller.visible}
      onOpenChange={controller.handleOpenChange}
      shouldFilter={false}
      onOpenAutoFocus={controller.handleOpenAutoFocus}
      onCloseAutoFocus={controller.handleCloseAutoFocus}
      onEscapeKeyDown={(event) => {
        if (controller.query !== '' && !controller.emojiInput.open) {
          event.preventDefault()
          controller.emojiInput.handleValueChange('')
        }
      }}
      title={t('auto.components.WorktreeJumpPalette.4ee378034d', 'Jump to...')}
      description={
        botsEnabled
          ? t(
              'bots.palette.description',
              'Search bots, chats, terminals, workspaces, tasks, settings, and actions'
            )
          : t(
              'auto.components.WorktreeJumpPalette.2770f02910',
              'Search chats, terminals, workspaces, tasks, settings, and actions'
            )
      }
      surface="palette"
      contentClassName="@container/palette top-[88px] w-[640px] max-w-[96vw] max-h-[calc(100vh-112px)] overflow-hidden"
      commandProps={{
        loop: true,
        value: selectedKey,
        onValueChange: (nextKey: string) => {
          setLocalSelection(localPaletteSelectionFor(nextKey, controller.commandSelectedItemId))
          if (!isEmptyQueryRenderKey(nextKey)) {
            controller.handleCommandSelectionChange(nextKey)
          }
        },
        className: 'jump-palette-command bg-transparent [&_[cmdk-item]]:px-3',
        onKeyDown: keyboardSelectionReveal.onKeyDown,
        onKeyDownCapture: (event: React.KeyboardEvent) => {
          if (
            event.key === 'Tab' &&
            event.target === controller.inputRef.current &&
            !scoped &&
            !controller.emojiInput.open &&
            !event.altKey &&
            !event.ctrlKey &&
            !event.metaKey
          ) {
            event.preventDefault()
            event.stopPropagation()
            setScope((current) => nextPaletteScope(current, event.shiftKey ? -1 : 1))
            return
          }
          if (!resultsReady && (RESULT_KEYS.has(event.key) || event.ctrlKey || event.metaKey)) {
            revealResultsNow()
          }
          if (selectedTask && event.key === 'Enter' && (isMac ? event.metaKey : event.ctrlKey)) {
            event.preventDefault()
            event.stopPropagation()
            controller.handleSelectTask(selectedTask.result, true)
            return
          }
          if (
            MOVE_KEYS.has(event.key) &&
            !(event.target instanceof HTMLInputElement && isCommandInputCaretKey(event))
          ) {
            controller.selectionMovedByUserRef.current = true
          }
        }
      }}
    >
      <CommandInput
        ref={controller.inputRef}
        variant="palette"
        placeholder={placeholder}
        truncatePlaceholder
        aria-label={scoped ? t('bots.palette.scopedLabel', 'Search bots') : placeholder}
        aria-describedby={botsEnabled && !scoped ? scopeHintId : undefined}
        value={controller.query}
        onValueChange={controller.emojiInput.handleValueChange}
        onClick={(event) => controller.emojiInput.syncCursor(event.currentTarget)}
        onSelect={(event) => controller.emojiInput.syncCursor(event.currentTarget)}
        onKeyDown={(event) => controller.emojiInput.handleKeyDown(event)}
        wrapperClassName={`${CONTROL_HEIGHT.lg} mx-1.5 mt-1.5 rounded-none border-0 bg-transparent px-3 py-0 shadow-none`}
        iconClassName="size-[18px]"
        className="h-full min-w-0 flex-1 py-0 text-[15px] [&+span_span]:text-[15px]"
        leading={
          scoped ? (
            <button
              type="button"
              tabIndex={-1}
              aria-label={t('bots.palette.chipLabel', 'Bots, show everything')}
              className="mr-2 inline-flex shrink-0 items-center gap-1 rounded-md bg-accent px-1.5 py-0.5 text-[12px] font-medium text-foreground hover:bg-accent/80"
              onMouseDown={(event) => event.preventDefault()}
              onClick={() => controller.botScope.leaveBotScope('')}
            >
              {t('bots.palette.chip', 'Bots')}
              <X className="size-3 text-muted-foreground" aria-hidden="true" />
            </button>
          ) : null
        }
        trailing={
          <div ref={controller.setDialogElementFromNode} className="shrink-0">
            <PaletteFilterMenu
              model={controller.filterModel}
              filter={controller.filter}
              onFilterChange={controller.setFilter}
              onRequestInputFocus={controller.focusPaletteInput}
              portalContainer={controller.dialogElement}
              pausedReason={
                scoped
                  ? t('bots.palette.filtersPaused', 'Filters apply to workspaces, not bots')
                  : null
              }
            />
          </div>
        }
      />
      <WorkspaceEmojiSuggestionPopover
        anchorRef={controller.inputRef}
        open={controller.emojiInput.open}
        commandValue={controller.emojiInput.commandValue}
        heading={t('auto.components.new.workspace.SmartWorkspaceNameField.emoji', 'Emoji')}
        suggestions={controller.emojiInput.suggestions}
        onCommandValueChange={controller.emojiInput.onCommandValueChange}
        onSelect={controller.emojiInput.selectSuggestion}
        onOpenChange={(open) => !open && controller.emojiInput.close()}
        portalContainer={controller.dialogElement}
        side="bottom"
        contentClassName="w-80"
      />
      {botsEnabled && !scoped ? (
        <span id={scopeHintId} className="sr-only">
          {t('bots.palette.scopeHint', 'Type @ to show only bots')}
        </span>
      ) : null}
      {scoped ? null : (
        <>
          <PaletteScopeRow scope={scope} counts={counts} onScopeChange={setScope} />
          <PaletteFilterChips
            model={controller.filterModel}
            filter={controller.filter}
            onFilterChange={controller.setFilter}
          />
        </>
      )}
      <CommandList
        ref={controller.listRef}
        variant="palette"
        animateHeight
        aria-busy={showLoadingSkeleton || undefined}
        onPointerMoveCapture={keyboardSelectionReveal.onPointerMove}
        onPointerDownCapture={() => {
          controller.selectionMovedByUserRef.current = true
        }}
        className="h-[min(calc(var(--cmdk-list-height,388px)+18px),440px,calc(100vh-14rem))] max-h-[min(440px,calc(100vh-14rem))]"
      >
        {showLoadingSkeleton ? (
          <WorktreeJumpPaletteLoadingSkeleton />
        ) : noVisibleResults && awaitingTaskResults ? null : noVisibleResults ? (
          <PaletteState
            title={scope === 'all' && !hasQueryText ? emptyState.title : noMatchTitle}
            subtitle={scope === 'all' && !hasQueryText ? emptyState.subtitle : ''}
          />
        ) : (
          <>
            {controller.botScopeNote ? (
              <div className="mx-0.5 mt-2 px-3 py-1.5 text-[12px] text-muted-foreground">
                {controller.botScopeNote}
              </div>
            ) : null}
            {visibleEntries.map(({ entry, renderKey }) => (
              <WorktreeJumpPaletteEntry
                key={renderKey}
                entry={entry}
                renderKey={renderKey}
                controller={controller}
              />
            ))}
          </>
        )}
        <WorktreeJumpPaletteTaskSearchStatus
          loading={controller.taskSearchLoading || (!showLoadingSkeleton && awaitingTaskResults)}
          failures={controller.taskSearchFailures}
          onRetry={controller.retryTaskSearch}
        />
      </CommandList>
      <PaletteFooter
        enterAction={paletteEnterAction(selectedEntry)}
        taskCreateKeys={selectedTask ? [modKey, 'Enter'] : null}
        hasQuery={controller.query !== ''}
        botHint={scoped ? 'scoped' : botsEnabled ? 'available' : null}
      />
      <div aria-live="polite" className="sr-only">
        {showLoadingSkeleton ? (
          t('worktreeJumpPalette.loadingResults', 'Loading search results')
        ) : (
          <>
            {scoped
              ? t('bots.palette.scopedStatus', 'Showing only bots. {{count}} results found.', {
                  count: controller.selectableItems.filter((item) => item.type === 'extra').length,
                  defaultValue_one: 'Showing only bots. {{count}} result found.'
                })
              : null}
            {!scoped && controller.filterActive
              ? `${t('worktreeJumpPalette.filter.ariaActiveCount', 'Filter: {{count}} active.', {
                  count: getPaletteFilterSelectionCount(controller.filter),
                  defaultValue_one: 'Filter: {{count}} active.'
                })} `
              : ''}
            {scoped
              ? null
              : controller.deferredQuery.trim()
                ? t(
                    'auto.components.WorktreeJumpPalette.resultsFound',
                    '{{count}} results found.',
                    {
                      count: scope === 'all' ? resultCount : visibleCount,
                      defaultValue_one: '{{count}} result found.'
                    }
                  )
                : t(
                    'auto.components.WorktreeJumpPalette.itemsAvailable',
                    '{{count}} items available.',
                    {
                      count: visibleCount,
                      defaultValue_one: '{{count}} item available.'
                    }
                  )}
            {controller.showCreateAction
              ? ` ${t('auto.components.WorktreeJumpPalette.createActionAvailable', 'Create worktree action available.')}`
              : ''}
          </>
        )}
      </div>
    </CommandDialog>
  )

  return (
    <TooltipProvider>
      <PaletteLiveStatusProvider active={controller.paletteStatusInputsActive}>
        {paletteDialog}
      </PaletteLiveStatusProvider>
    </TooltipProvider>
  )
}
