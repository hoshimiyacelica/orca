import type React from 'react'
import { ArrowUpDown } from 'lucide-react'
import { Button } from '@/components/ui/button'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuTrigger
} from '@/components/ui/dropdown-menu'
import { CONTROL_HEIGHT } from '@/components/ui/flat-surface-classes'
import { cn } from '@/lib/class-names'
import { translate } from '@/i18n/i18n'
import type { Translate } from '@/i18n/use-translate'
import type { AiVaultSortMenu } from '@/components/right-sidebar/ai-vault/scope/ai-vault-sort-options'

export function aiVaultResultCountLabel(count: number, t: Translate = translate): string {
  return t('sessionSearch.panel.resultCount', '{{count}} results', {
    count,
    defaultValue_one: '{{count}} result'
  })
}

export function aiVaultSessionCountLabel(
  shown: number,
  loaded: number,
  t: Translate = translate
): string {
  if (shown !== loaded) {
    return t('sessionSearch.panel.sessionsShownOfLoaded', '{{shown}} of {{count}} sessions', {
      shown,
      count: loaded,
      defaultValue_one: '{{shown}} of {{count}} session'
    })
  }
  return t('sessionSearch.panel.sessionCount', '{{count}} sessions', {
    count: shown,
    defaultValue_one: '{{count}} session'
  })
}

export function AiVaultSessionListBar<Value extends string>({
  label,
  value,
  menu,
  onChange
}: {
  label: string
  value: Value
  menu: AiVaultSortMenu<Value>
  onChange: (value: Value) => void
}): React.JSX.Element {
  const selected = menu.options.find((option) => option.value === value)
  return (
    <div
      className={cn('flex shrink-0 items-center gap-2 pl-3 pr-1.5', CONTROL_HEIGHT.sm)}
      data-testid="ai-vault-session-list-bar"
    >
      <span className="min-w-0 flex-1 truncate text-[11px] tabular-nums text-foreground-tertiary">
        {label}
      </span>
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button
            variant="ghost-muted"
            size="icon-xs"
            className="shrink-0"
            aria-label={menu.ariaLabel(selected?.label ?? '')}
            title={selected?.label}
          >
            <ArrowUpDown />
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end" className="min-w-0">
          <DropdownMenuRadioGroup
            value={value}
            onValueChange={(next) => {
              const picked = menu.options.find((option) => option.value === next)
              if (picked) {
                onChange(picked.value)
              }
            }}
          >
            {menu.options.map((option) => (
              <DropdownMenuRadioItem key={option.value} value={option.value}>
                {option.label}
              </DropdownMenuRadioItem>
            ))}
          </DropdownMenuRadioGroup>
        </DropdownMenuContent>
      </DropdownMenu>
    </div>
  )
}
