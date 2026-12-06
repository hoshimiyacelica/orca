import { useContext } from 'react'
import { Check } from 'lucide-react'
import { CommandItem } from '@/components/ui/command'
import { ModelPickerAgentContext } from '@/components/icons/model-picker-agent-context'
import {
  ProviderMonochromeIcon,
  resolveModelVendorGlyph
} from '@/components/icons/ModelProviderIcon'

export function AgentPickerModelRow({
  value,
  label,
  detail,
  current,
  disabled,
  onSelect
}: {
  value: string
  label: string
  detail?: string
  current: boolean
  disabled?: boolean
  onSelect: () => void
}) {
  const agent = useContext(ModelPickerAgentContext)
  return (
    <CommandItem
      value={value}
      keywords={detail ? [label, detail] : [label]}
      selection="palette"
      disabled={disabled}
      data-current={current}
      aria-current={current || undefined}
      onSelect={onSelect}
      onMouseDown={(event) => event.preventDefault()}
    >
      <ProviderMonochromeIcon
        glyph={resolveModelVendorGlyph(agent, value)}
        size={14}
        className="text-muted-foreground"
      />
      <span
        className="flex min-w-0 flex-1 items-baseline gap-2"
        title={detail ? `${label} ${detail}` : undefined}
      >
        <span className="min-w-0 truncate">{label}</span>
        {detail ? (
          <span className="min-w-0 shrink-[0.2] truncate text-xs text-muted-foreground">
            {detail}
          </span>
        ) : null}
      </span>
      <span className="flex size-3.5 shrink-0 items-center justify-center">
        {current ? <Check className="size-3.5 text-muted-foreground" /> : null}
      </span>
    </CommandItem>
  )
}
