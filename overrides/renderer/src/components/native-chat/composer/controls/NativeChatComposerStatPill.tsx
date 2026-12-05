import { Fragment, useState, type ReactNode } from 'react'
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover'
import { cn } from '@/lib/class-names'

export type NativeChatComposerStatRow = { label: string; value: string }

const PILL_CLASS =
  'inline-flex h-7 min-w-0 items-center gap-1.5 rounded-md px-2 text-[12px] whitespace-nowrap tabular-nums text-muted-foreground outline-none [&_svg]:size-3.5 [&_svg]:shrink-0'

function StatReading({ icon, readings }: { icon: ReactNode; readings: readonly string[] }) {
  return (
    <>
      {icon}
      <span className="min-w-0 truncate">
        {readings.map((reading, index) => (
          <Fragment key={reading}>
            {index > 0 ? (
              <span aria-hidden className="mx-1.5 text-muted-foreground/50">
                ·
              </span>
            ) : null}
            {reading}
          </Fragment>
        ))}
      </span>
    </>
  )
}

export function NativeChatComposerStatPill({
  stat,
  icon,
  readings,
  title,
  titleValue,
  rows,
  note
}: {
  stat: string
  icon: ReactNode
  readings: readonly string[]
  title: string
  titleValue: string
  rows: readonly NativeChatComposerStatRow[]
  note?: string
}): React.JSX.Element {
  const [open, setOpen] = useState(false)
  const text = readings.join(' · ')
  if (rows.length === 0) {
    return (
      <span data-composer-stat={stat} title={text} className={PILL_CLASS}>
        <StatReading icon={icon} readings={readings} />
      </span>
    )
  }
  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <button
          type="button"
          data-composer-stat={stat}
          aria-label={text}
          aria-haspopup="dialog"
          aria-expanded={open}
          className={cn(
            PILL_CLASS,
            'cursor-pointer hover:bg-accent hover:text-accent-foreground focus-visible:ring-2 focus-visible:ring-ring',
            open && 'bg-accent text-accent-foreground'
          )}
          onMouseDown={(event) => event.preventDefault()}
        >
          <StatReading icon={icon} readings={readings} />
        </button>
      </PopoverTrigger>
      <PopoverContent
        role="dialog"
        aria-label={title}
        side="top"
        align="start"
        sideOffset={8}
        className="w-72"
        onOpenAutoFocus={(event) => event.preventDefault()}
        onCloseAutoFocus={(event) => event.preventDefault()}
      >
        <div className="p-4">
          <div className="flex items-baseline justify-between gap-3 text-sm">
            <span className="flex items-center gap-1.5 font-medium text-foreground [&_svg]:size-3.5">
              {icon}
              {title}
            </span>
            <span className="tabular-nums text-muted-foreground">{titleValue}</span>
          </div>
          <div aria-hidden className="mt-2 border-t border-border" />
          <dl className="mt-3 grid grid-cols-[1fr_auto] gap-x-4 gap-y-1 text-xs">
            {rows.map((row) => (
              <Fragment key={row.label}>
                <dt className="text-muted-foreground">{row.label}</dt>
                <dd className="text-right tabular-nums text-foreground">{row.value}</dd>
              </Fragment>
            ))}
          </dl>
          {note ? <p className="mt-3 text-2xs text-muted-foreground">{note}</p> : null}
        </div>
      </PopoverContent>
    </Popover>
  )
}
