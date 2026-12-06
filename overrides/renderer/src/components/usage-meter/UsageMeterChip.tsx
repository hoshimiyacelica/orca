import React from 'react'
import { Settings, TriangleAlert } from 'lucide-react'
import {
  ContextMenu,
  ContextMenuContent,
  ContextMenuItem,
  ContextMenuLabel,
  ContextMenuRadioGroup,
  ContextMenuRadioItem,
  ContextMenuSeparator,
  ContextMenuTrigger
} from '@/components/ui/context-menu'
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover'
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip'
import { CONTROL_HEIGHT, FOCUS_RING_CLASS } from '@/components/ui/flat-surface-classes'
import {
  ProviderMonochromeIcon,
  resolveUsageProviderGlyph
} from '@/components/icons/ModelProviderIcon'
import { getUsageProviderAccountsSectionId } from '@/components/status-bar/usage/usage-provider-settings-target'
import { useTranslate } from '@/i18n/use-translate'
import type { Translate } from '@/i18n/use-translate'
import { cn } from '@/lib/class-names'
import { useAppStore } from '@/store'
import { getProviderDisplayName } from '@shared/agent-usage/display/usage-provider-windows'
import {
  USAGE_METER_IDLE_OPACITY,
  moveUsageMeterKey,
  orderUsageMeterEntries,
  projectUsageMeterEntries,
  resolveDisplayedWindow,
  usageMeterLevel,
  usageMeterPercent,
  type UsageMeterEntry,
  type UsageMeterWindowKind
} from '@/components/usage-meter/usage-meter-model'
import {
  usageMeterWindowChoices,
  usageMeterWindowLabel
} from '@/components/usage-meter/usage-meter-labels'
import {
  useUsageMeterChipWindow,
  useUsageMeterOrder,
  useUsageMeterRefresh
} from '@/components/usage-meter/use-usage-meter'
import {
  USAGE_METER_LEVEL_TEXT_CLASS,
  UsageMeterPanel
} from '@/components/usage-meter/UsageMeterPanel'

const CHIP_GLYPH = 14 as const
const PANEL_OFFSET = 8

function ChipItem({
  entry,
  preferred
}: {
  entry: UsageMeterEntry
  preferred: UsageMeterWindowKind
}): React.JSX.Element {
  const resolution = resolveDisplayedWindow(entry.windows, preferred)
  const idle = entry.sharesProvider && !entry.active
  const level = resolution ? usageMeterLevel(resolution.window.usedFraction) : 'accent'
  return (
    <span
      data-usage-meter-chip={entry.key}
      className="flex h-full shrink-0 items-center gap-1.5"
      style={{ opacity: idle ? USAGE_METER_IDLE_OPACITY : undefined }}
    >
      <ProviderMonochromeIcon glyph={resolveUsageProviderGlyph(entry.provider)} size={CHIP_GLYPH} />
      {resolution ? (
        <span
          className={cn('tabular-nums', level !== 'accent' && USAGE_METER_LEVEL_TEXT_CLASS[level])}
        >
          {usageMeterPercent(resolution.window.usedFraction)}%
        </span>
      ) : null}
      {!resolution && entry.error !== null ? (
        <TriangleAlert className={cn('size-3.5', USAGE_METER_LEVEL_TEXT_CLASS.danger)} />
      ) : null}
    </span>
  )
}

function summaryLine(
  entry: UsageMeterEntry,
  preferred: UsageMeterWindowKind,
  t: Translate
): string {
  const resolution = resolveDisplayedWindow(entry.windows, preferred)
  const status = resolution
    ? `${usageMeterWindowLabel(resolution.window.kind, t)} ${usageMeterPercent(resolution.window.usedFraction)}%`
    : (entry.error ?? '')
  return `${getProviderDisplayName(entry.provider)} · ${entry.title}: ${status}`
}

function useOverflowing(
  contentKey: string
): readonly [React.Dispatch<React.SetStateAction<HTMLElement | null>>, boolean] {
  const [node, setNode] = React.useState<HTMLElement | null>(null)
  const [overflowing, setOverflowing] = React.useState(false)
  React.useEffect(() => {
    if (!node) {
      return undefined
    }
    const measure = (): void => setOverflowing(node.scrollHeight > node.clientHeight + 0.5)
    const observer = new ResizeObserver(measure)
    observer.observe(node)
    for (const child of Array.from(node.children)) {
      observer.observe(child)
    }
    measure()
    return () => observer.disconnect()
  }, [node, contentKey])
  return [setNode, overflowing]
}

export function UsageMeterChip(): React.JSX.Element | null {
  const t = useTranslate()
  const rateLimits = useAppStore((s) => s.rateLimits)
  const names = useAppStore((s) => s.settings?.managedAccountDisplayNames)
  const openSettingsTarget = useAppStore((s) => s.openSettingsTarget)
  const openSettingsPage = useAppStore((s) => s.openSettingsPage)
  const [savedOrder, setSavedOrder] = useUsageMeterOrder()
  const [chipWindow, setChipWindow] = useUsageMeterChipWindow()
  const [panelOpen, setPanelOpen] = React.useState(false)
  const [tooltipOpen, setTooltipOpen] = React.useState(false)
  useUsageMeterRefresh(panelOpen)

  const entries = React.useMemo(
    () => orderUsageMeterEntries(projectUsageMeterEntries(rateLimits, names), savedOrder),
    [rateLimits, names, savedOrder]
  )
  const [listRef, overflowing] = useOverflowing(entries.map((entry) => entry.key).join('\n'))

  if (entries.length === 0) {
    return null
  }

  const handleMove = (key: string, to: number): void => {
    setSavedOrder(
      moveUsageMeterKey(
        savedOrder,
        entries.map((entry) => entry.key),
        key,
        to
      )
    )
  }

  const handleOpenProviderSettings = (): void => {
    const sectionId = getUsageProviderAccountsSectionId(entries[0].provider)
    setPanelOpen(false)
    openSettingsTarget({ pane: 'accounts', repoId: null, ...(sectionId ? { sectionId } : {}) })
    openSettingsPage()
  }

  const handleWindowChange = (value: string): void => {
    if (value === 'session' || value === 'week') {
      setChipWindow(value)
    }
  }

  return (
    <div className="w-full">
      <ContextMenu>
        <Popover open={panelOpen} onOpenChange={setPanelOpen}>
          <Tooltip open={tooltipOpen && !panelOpen} onOpenChange={setTooltipOpen}>
            <ContextMenuTrigger asChild>
              <TooltipTrigger asChild>
                <PopoverTrigger asChild>
                  <button
                    type="button"
                    data-usage-meter-trigger=""
                    aria-description={entries
                      .map((entry) => summaryLine(entry, chipWindow, t))
                      .join('\n')}
                    className={cn(
                      FOCUS_RING_CLASS,
                      CONTROL_HEIGHT.md,
                      'flex w-full min-w-0 items-center gap-3 rounded-[6px] px-2 text-left text-[11px] leading-4 text-foreground-tertiary hover:bg-surface-hover active:bg-surface-pressed aria-expanded:bg-surface-hover'
                    )}
                  >
                    <span
                      ref={listRef}
                      aria-hidden
                      className={cn(
                        CONTROL_HEIGHT.md,
                        'flex min-w-0 flex-1 flex-wrap items-center gap-x-3 overflow-hidden'
                      )}
                    >
                      {entries.map((entry) => (
                        <ChipItem key={entry.key} entry={entry} preferred={chipWindow} />
                      ))}
                    </span>
                    {overflowing ? <span className="shrink-0">…</span> : null}
                  </button>
                </PopoverTrigger>
              </TooltipTrigger>
            </ContextMenuTrigger>
            <TooltipContent side="top" align="start" sideOffset={4}>
              {t('auto.components.status.bar.UsageRosterPanel.openDetails', 'Open usage details')}
            </TooltipContent>
          </Tooltip>
          <PopoverContent
            side="top"
            align="start"
            sideOffset={PANEL_OFFSET}
            className="w-(--radix-popover-trigger-width) rounded-[12px] p-[6px]"
          >
            <UsageMeterPanel
              entries={entries}
              onMove={handleMove}
              onOpenProviderSettings={handleOpenProviderSettings}
            />
          </PopoverContent>
        </Popover>
        <ContextMenuContent>
          <ContextMenuLabel>
            {t('overrides.usageMeter.chipWindowHeading', 'Period shown in the sidebar')}
          </ContextMenuLabel>
          <ContextMenuRadioGroup value={chipWindow} onValueChange={handleWindowChange}>
            {usageMeterWindowChoices(t).map((choice) => (
              <ContextMenuRadioItem key={choice.kind} value={choice.kind}>
                {choice.label}
              </ContextMenuRadioItem>
            ))}
          </ContextMenuRadioGroup>
          <ContextMenuSeparator />
          <ContextMenuItem onSelect={() => setPanelOpen(true)}>
            {t('auto.components.status.bar.UsageRosterPanel.openDetails', 'Open usage details')}
          </ContextMenuItem>
          <ContextMenuItem onSelect={handleOpenProviderSettings}>
            <Settings />
            {t('auto.components.status.bar.StatusBar.75ded02687', 'Manage Accounts…')}
          </ContextMenuItem>
        </ContextMenuContent>
      </ContextMenu>
    </div>
  )
}
