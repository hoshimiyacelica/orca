import React from 'react'
import {
  DndContext,
  PointerSensor,
  closestCenter,
  useSensor,
  useSensors,
  type DragEndEvent
} from '@dnd-kit/core'
import { SortableContext, useSortable, verticalListSortingStrategy } from '@dnd-kit/sortable'
import { GripVertical } from 'lucide-react'
import { Badge } from '@/components/ui/badge'
import { Progress } from '@/components/ui/progress'
import { useResetCountdownClock } from '@/components/status-bar/usage/useResetCountdownClock'
import { useIntlLocale, useTranslate } from '@/i18n/use-translate'
import type { Translate } from '@/i18n/use-translate'
import { cn } from '@/lib/class-names'
import {
  USAGE_METER_IDLE_OPACITY,
  usageMeterLevel,
  usageMeterPanelHeight,
  usageMeterPercent,
  type UsageMeterEntry,
  type UsageMeterLevel
} from '@/components/usage-meter/usage-meter-model'
import {
  formatUsageMeterResetAt,
  usageMeterWindowLabel
} from '@/components/usage-meter/usage-meter-labels'
import { UsageMeterMark } from '@/components/usage-meter/UsageMeterMark'

export const USAGE_METER_LEVEL_TEXT_CLASS: Readonly<Record<UsageMeterLevel, string>> = {
  accent: 'text-muted-foreground',
  warning: 'text-status-warning-text',
  danger: 'text-destructive'
}

const LEVEL_BAR_CLASS: Readonly<Record<UsageMeterLevel, string>> = {
  accent: '[&>[data-slot=progress-indicator]]:bg-foreground/60',
  warning: '[&>[data-slot=progress-indicator]]:bg-status-warning',
  danger: '[&>[data-slot=progress-indicator]]:bg-destructive'
}

type PanelRowProps = {
  entry: UsageMeterEntry
  index: number
  count: number
  now: number
  onMove: (key: string, to: number) => void
}

function PanelRow({ entry, index, count, now, onMove }: PanelRowProps): React.JSX.Element {
  const t = useTranslate()
  const intlLocale = useIntlLocale()
  const { setNodeRef, setActivatorNodeRef, attributes, listeners, transform, transition } =
    useSortable({ id: entry.key })
  const idle = entry.sharesProvider && !entry.active

  const handleGripKeyDown = (event: React.KeyboardEvent): void => {
    if (!event.altKey || (event.key !== 'ArrowUp' && event.key !== 'ArrowDown')) {
      return
    }
    event.preventDefault()
    const target = event.key === 'ArrowUp' ? index - 1 : index + 1
    if (target >= 0 && target < count) {
      onMove(entry.key, target)
    }
  }

  return (
    <div
      ref={setNodeRef}
      data-usage-meter-row={entry.key}
      className="flex h-[68px] flex-col justify-center gap-1 px-3"
      style={{
        transform: transform ? `translate3d(0, ${transform.y}px, 0)` : undefined,
        transition,
        opacity: idle ? USAGE_METER_IDLE_OPACITY : undefined
      }}
    >
      <div className="flex items-center gap-2">
        <button
          type="button"
          ref={setActivatorNodeRef}
          {...attributes}
          {...listeners}
          aria-label={t('overrides.usageMeter.reorder', 'Reorder {{name}}', { name: entry.title })}
          onKeyDown={handleGripKeyDown}
          className="flex size-4 shrink-0 cursor-grab items-center justify-center rounded-sm text-muted-foreground focus-visible:ring-1 focus-visible:ring-ring focus-visible:outline-none"
        >
          <GripVertical className="size-3.5" />
        </button>
        <UsageMeterMark provider={entry.provider} size={16} />
        <span className="min-w-0 flex-1 truncate text-xs font-medium">{entry.title}</span>
        {entry.sharesProvider && entry.active ? (
          <Badge variant="accountTag">
            {t('auto.components.settings.PluginInUseAction.inUse', 'In use')}
          </Badge>
        ) : null}
      </div>
      {entry.windows.map((window) => (
        <WindowLine
          key={window.kind}
          label={usageMeterWindowLabel(window.kind, t)}
          usedFraction={window.usedFraction}
          caption={formatUsageMeterResetAt(window.resetsAt, now, intlLocale, t)}
        />
      ))}
      {entry.windows.length === 0 ? (
        <div className={cn('truncate text-2xs', USAGE_METER_LEVEL_TEXT_CLASS.danger)}>
          {entry.error ??
            t('auto.components.status.bar.UsageRosterPanel.usageUnavailable', 'Usage unavailable')}
        </div>
      ) : null}
    </div>
  )
}

function WindowLine({
  label,
  usedFraction,
  caption
}: {
  label: string
  usedFraction: number
  caption: string | null
}): React.JSX.Element {
  const level = usageMeterLevel(usedFraction)
  return (
    <div className="flex items-center gap-2 text-2xs">
      <span className="w-14 shrink-0 truncate text-muted-foreground">{label}</span>
      <Progress
        value={usedFraction * 100}
        className={cn('min-w-8 flex-1 bg-foreground/10', LEVEL_BAR_CLASS[level])}
      />
      <span
        className={cn('w-8 shrink-0 text-right tabular-nums', USAGE_METER_LEVEL_TEXT_CLASS[level])}
      >
        {usageMeterPercent(usedFraction)}%
      </span>
      {caption ? (
        <span title={caption} className="min-w-0 truncate text-muted-foreground">
          {caption}
        </span>
      ) : null}
    </div>
  )
}

export function UsageMeterPanel({
  entries,
  onMove,
  onOpenProviderSettings
}: {
  entries: readonly UsageMeterEntry[]
  onMove: (key: string, to: number) => void
  onOpenProviderSettings: () => void
}): React.JSX.Element {
  const t: Translate = useTranslate()
  const resetTimes = React.useMemo(
    () => entries.flatMap((entry) => entry.windows.map((window) => window.resetsAt)),
    [entries]
  )
  const now = useResetCountdownClock(resetTimes)
  const sensors = useSensors(useSensor(PointerSensor, { activationConstraint: { distance: 4 } }))
  const keys = React.useMemo(() => entries.map((entry) => entry.key), [entries])

  const handleDragEnd = ({ active, over }: DragEndEvent): void => {
    const to = over ? keys.indexOf(String(over.id)) : -1
    if (to !== -1) {
      onMove(String(active.id), to)
    }
  }

  return (
    <div className="flex flex-col py-2">
      <div className="px-3 pb-1 text-xs font-medium text-muted-foreground">
        {t('auto.components.status.bar.UsageRosterPanel.title', 'Usage')}
      </div>
      <div
        className="overflow-x-hidden overflow-y-auto scrollbar-sleek"
        style={{ maxHeight: usageMeterPanelHeight(entries) }}
      >
        <DndContext sensors={sensors} collisionDetection={closestCenter} onDragEnd={handleDragEnd}>
          <SortableContext items={keys} strategy={verticalListSortingStrategy}>
            {entries.map((entry, index) => (
              <PanelRow
                key={entry.key}
                entry={entry}
                index={index}
                count={entries.length}
                now={now}
                onMove={onMove}
              />
            ))}
          </SortableContext>
        </DndContext>
      </div>
      <button
        type="button"
        onClick={onOpenProviderSettings}
        className="mt-1 px-3 pt-1 text-left text-xs text-muted-foreground hover:text-foreground focus-visible:outline-none focus-visible:text-foreground"
      >
        {t('auto.components.status.bar.StatusBar.75ded02687', 'Manage Accounts…')}
      </button>
    </div>
  )
}
