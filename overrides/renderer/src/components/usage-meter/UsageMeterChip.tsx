import React from 'react'
import { TriangleAlert } from 'lucide-react'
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
import { UsageMeterMark } from '@/components/usage-meter/UsageMeterMark'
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

function ChipItem({
  entry,
  preferred
}: {
  entry: UsageMeterEntry
  preferred: UsageMeterWindowKind
}): React.JSX.Element {
  const resolution = resolveDisplayedWindow(entry.windows, preferred)
  const idle = entry.sharesProvider && !entry.active
  const failed = entry.error !== null || resolution === null
  const level = resolution ? usageMeterLevel(resolution.window.usedFraction) : 'danger'
  return (
    <span
      data-usage-meter-chip={entry.key}
      className={cn(
        'mr-3 inline-flex items-center gap-1 align-middle',
        failed ? USAGE_METER_LEVEL_TEXT_CLASS.danger : USAGE_METER_LEVEL_TEXT_CLASS[level]
      )}
      style={{ opacity: idle ? USAGE_METER_IDLE_OPACITY : undefined }}
    >
      <UsageMeterMark provider={entry.provider} size={14} />
      {failed || !resolution ? (
        <TriangleAlert className="size-3" />
      ) : (
        <span className="tabular-nums">{usageMeterPercent(resolution.window.usedFraction)}%</span>
      )}
    </span>
  )
}

function tooltipLine(
  entry: UsageMeterEntry,
  preferred: UsageMeterWindowKind,
  t: Translate
): string {
  const subject = [getProviderDisplayName(entry.provider), entry.accountName]
    .filter(Boolean)
    .join(' · ')
  const resolution = resolveDisplayedWindow(entry.windows, preferred)
  if (!resolution) {
    return `${subject}: ${t('auto.components.status.bar.UsageRosterPanel.usageUnavailable', 'Usage unavailable')}`
  }
  const label = usageMeterWindowLabel(resolution.window.kind, t)
  return `${subject}: ${label} ${usageMeterPercent(resolution.window.usedFraction)}%`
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

  const handleOpenUsage = (): void => setPanelOpen(true)

  const handleWindowChange = (value: string): void => {
    if (value === 'session' || value === 'week') {
      setChipWindow(value)
    }
  }

  return (
    <ContextMenu>
      <Popover open={panelOpen} onOpenChange={setPanelOpen}>
        <Tooltip open={tooltipOpen && !panelOpen} onOpenChange={setTooltipOpen}>
          <ContextMenuTrigger asChild>
            <TooltipTrigger asChild>
              <PopoverTrigger asChild>
                <button
                  type="button"
                  data-usage-meter-trigger=""
                  className="flex w-full min-w-0 items-center border-t border-worktree-sidebar-border px-3 py-1.5 text-left text-xs hover:bg-accent focus-visible:ring-1 focus-visible:ring-ring focus-visible:outline-none"
                >
                  <span className="block min-w-0 flex-1 truncate whitespace-nowrap">
                    {entries.map((entry) => (
                      <ChipItem key={entry.key} entry={entry} preferred={chipWindow} />
                    ))}
                  </span>
                </button>
              </PopoverTrigger>
            </TooltipTrigger>
          </ContextMenuTrigger>
          <TooltipContent side="top" align="start" sideOffset={4}>
            {entries.map((entry) => (
              <div key={entry.key}>{tooltipLine(entry, chipWindow, t)}</div>
            ))}
          </TooltipContent>
        </Tooltip>
        <PopoverContent
          side="top"
          align="start"
          sideOffset={4}
          className="w-(--radix-popover-trigger-width) p-0"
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
        <ContextMenuItem onSelect={handleOpenUsage}>
          {t('auto.components.status.bar.UsageRosterPanel.openDetails', 'Open usage details')}
        </ContextMenuItem>
        <ContextMenuItem onSelect={handleOpenProviderSettings}>
          {t('auto.components.status.bar.StatusBar.75ded02687', 'Manage Accounts…')}
        </ContextMenuItem>
      </ContextMenuContent>
    </ContextMenu>
  )
}
