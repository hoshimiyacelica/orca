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
import { GripVertical, Settings } from 'lucide-react'
import { Badge } from '@/components/ui/badge'
import { Progress } from '@/components/ui/progress'
import { MENU_LABEL_CLASS, menuSeparatorVariants } from '@/components/ui/menu-item'
import { CONTROL_HEIGHT, FOCUS_RING_CLASS } from '@/components/ui/flat-surface-classes'
import {
  ProviderMonochromeIcon,
  resolveUsageProviderGlyph
} from '@/components/icons/ModelProviderIcon'
import { useResetCountdownClock } from '@/components/status-bar/usage/useResetCountdownClock'
import { useIntlLocale, useTranslate } from '@/i18n/use-translate'
import { cn } from '@/lib/class-names'
import {
  USAGE_METER_IDLE_OPACITY,
  USAGE_METER_ROW_METRICS,
  usageMeterLevel,
  usageMeterPanelHeight,
  usageMeterPercent,
  usageMeterRowHeight,
  type UsageMeterEntry,
  type UsageMeterLevel,
  type UsageMeterWindow
} from '@/components/usage-meter/usage-meter-model'
import {
  formatUsageMeterResetAt,
  usageMeterWindowLabel
} from '@/components/usage-meter/usage-meter-labels'

export const USAGE_METER_LEVEL_TEXT_CLASS: Readonly<Record<UsageMeterLevel, string>> = {
  accent: 'text-muted-foreground',
  warning: 'text-status-warning-text',
  danger: 'text-destructive'
}

const LEVEL_BAR_CLASS: Readonly<Record<UsageMeterLevel, string>> = {
  accent: '[&>[data-slot=progress-indicator]]:bg-foreground/50',
  warning: '[&>[data-slot=progress-indicator]]:bg-status-warning',
  danger: '[&>[data-slot=progress-indicator]]:bg-destructive'
}

const DRAGGED_OPACITY = 0.35

function rowOpacity(dragging: boolean, idle: boolean): number {
  if (dragging) {
    return DRAGGED_OPACITY
  }
  return idle ? USAGE_METER_IDLE_OPACITY : 1
}

function Meter({ window, now }: { window: UsageMeterWindow; now: number }): React.JSX.Element {
  const t = useTranslate()
  const intlLocale = useIntlLocale()
  const level = usageMeterLevel(window.usedFraction)
  const resets = formatUsageMeterResetAt(window.resetsAt, now, intlLocale, t)
  return (
    <div
      className="flex flex-col justify-center gap-1"
      style={{ height: USAGE_METER_ROW_METRICS.meter }}
    >
      <div className="flex items-center gap-2 text-xs leading-4">
        <span className="shrink-0 text-muted-foreground">
          {usageMeterWindowLabel(window.kind, t)}
        </span>
        <span title={resets} className="ml-auto min-w-0 truncate text-right text-muted-foreground">
          {resets}
        </span>
        <span
          className={cn('shrink-0 font-medium tabular-nums', USAGE_METER_LEVEL_TEXT_CLASS[level])}
        >
          {usageMeterPercent(window.usedFraction)}%
        </span>
      </div>
      <Progress
        value={window.usedFraction * 100}
        className={cn('w-full bg-foreground/10', LEVEL_BAR_CLASS[level])}
      />
    </div>
  )
}

type AccountRowProps = {
  entry: UsageMeterEntry
  index: number
  count: number
  now: number
  onMove: (key: string, to: number) => void
}

function AccountRow({ entry, index, count, now, onMove }: AccountRowProps): React.JSX.Element {
  const t = useTranslate()
  const {
    setNodeRef,
    setActivatorNodeRef,
    attributes,
    listeners,
    transform,
    transition,
    isDragging
  } = useSortable({ id: entry.key })
  const opacity = rowOpacity(isDragging, entry.sharesProvider && !entry.active)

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
      className="group/row flex shrink-0 items-start gap-2 rounded-md px-2 hover:bg-surface-hover"
      style={{
        height: usageMeterRowHeight(entry),
        paddingBlock: USAGE_METER_ROW_METRICS.padding,
        transform: transform ? `translate3d(0, ${transform.y}px, 0)` : undefined,
        transition,
        opacity
      }}
    >
      <button
        type="button"
        ref={setActivatorNodeRef}
        {...attributes}
        {...listeners}
        aria-label={t('overrides.usageMeter.reorder', 'Drag to reorder')}
        onKeyDown={handleGripKeyDown}
        className={cn(
          FOCUS_RING_CLASS,
          'flex h-5 w-4 shrink-0 cursor-grab items-center justify-center rounded-sm text-muted-foreground/60 group-hover/row:text-muted-foreground active:cursor-grabbing'
        )}
      >
        <GripVertical className="size-4" />
      </button>
      <span className="flex h-5 w-4 shrink-0 items-center justify-center">
        <ProviderMonochromeIcon glyph={resolveUsageProviderGlyph(entry.provider)} size={16} />
      </span>
      <div
        className="flex min-w-0 flex-1 flex-col"
        style={{ gap: USAGE_METER_ROW_METRICS.meterGap }}
      >
        <div className="flex h-5 min-w-0 items-center gap-2">
          <span className="min-w-0 flex-1 truncate text-[13px] leading-5 font-medium text-foreground">
            {entry.title}
          </span>
          {entry.sharesProvider && entry.active ? (
            <Badge variant="accountTag" className="shrink-0">
              {t('auto.components.settings.PluginInUseAction.inUse', 'In use')}
            </Badge>
          ) : null}
        </div>
        {entry.windows.map((window) => (
          <Meter key={window.kind} window={window} now={now} />
        ))}
        {entry.windows.length === 0 ? (
          <div
            className={cn(
              'flex items-center truncate text-xs leading-4',
              entry.error ? USAGE_METER_LEVEL_TEXT_CLASS.danger : 'text-muted-foreground'
            )}
            style={{ height: USAGE_METER_ROW_METRICS.meter }}
          >
            {entry.error ??
              t(
                'auto.components.status.bar.UsageRosterPanel.usageUnavailable',
                'Usage unavailable'
              )}
          </div>
        ) : null}
      </div>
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
  const t = useTranslate()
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
    <div className="flex flex-col">
      <div className={MENU_LABEL_CLASS}>
        {t('auto.components.status.bar.UsageRosterPanel.title', 'Usage')}
      </div>
      <div
        className="flex flex-col overflow-x-hidden overflow-y-auto scrollbar-sleek"
        style={{ maxHeight: usageMeterPanelHeight(entries), gap: USAGE_METER_ROW_METRICS.listGap }}
      >
        <DndContext sensors={sensors} collisionDetection={closestCenter} onDragEnd={handleDragEnd}>
          <SortableContext items={keys} strategy={verticalListSortingStrategy}>
            {entries.map((entry, index) => (
              <AccountRow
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
      <div className={menuSeparatorVariants({ density: 'default' })} />
      <button
        type="button"
        onClick={onOpenProviderSettings}
        className={cn(
          FOCUS_RING_CLASS,
          CONTROL_HEIGHT.sm,
          'flex items-center gap-2 rounded-md px-2.5 text-left text-[13px] leading-4 hover:bg-surface-hover active:bg-surface-pressed'
        )}
      >
        <Settings className="size-[15px] stroke-[1.5] text-muted-foreground" />
        {t('auto.components.status.bar.StatusBar.75ded02687', 'Manage Accounts…')}
      </button>
    </div>
  )
}
