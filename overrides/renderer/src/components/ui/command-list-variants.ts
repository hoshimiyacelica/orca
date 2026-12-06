import { cva } from 'class-variance-authority'
import { CONTROL_HEIGHT } from '@/components/ui/flat-surface-classes'
import { menuSeparatorVariants } from '@/components/ui/menu-item'

export const commandGroupVariants = cva(
  'overflow-hidden text-foreground [&_[cmdk-group-heading]]:text-muted-foreground',
  {
    variants: {
      variant: {
        default:
          'p-1 [&_[cmdk-group-heading]]:px-2 [&_[cmdk-group-heading]]:py-1.5 [&_[cmdk-group-heading]]:text-xs [&_[cmdk-group-heading]]:font-medium',
        menu: 'p-0 [&_[cmdk-group-heading]]:px-2.5 [&_[cmdk-group-heading]]:pt-[5px] [&_[cmdk-group-heading]]:pb-[3px] [&_[cmdk-group-heading]]:text-2xs [&_[cmdk-group-heading]]:font-semibold'
      }
    },
    defaultVariants: { variant: 'default' }
  }
)

export const COMMAND_ITEM_BASE_CLASS = `${CONTROL_HEIGHT.md} relative flex cursor-default gap-2 select-none items-center rounded-md px-2 py-0 text-sm outline-none data-[selected=true]:bg-menu-selected data-[selected=true]:text-accent-foreground data-[disabled=true]:pointer-events-none data-[disabled=true]:opacity-50 [&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*="size-"])]:size-4`

export const commandItemVariants = cva('', {
  variants: {
    selection: {
      default: '',
      palette: 'jump-palette-item',
      menu: 'data-[selected=true]:bg-menu-selected data-[selected=true]:text-accent-foreground'
    },
    density: {
      default: '',
      workspace: 'h-auto px-3 py-2 text-xs',
      flush: 'h-auto p-0',
      menu: `${CONTROL_HEIGHT.sm} rounded-md px-2.5 py-0 text-[13px] leading-4`,
      picker: `${CONTROL_HEIGHT.lg} gap-2 rounded-md py-1 pr-1 pl-1.5`
    },
    shape: {
      default: '',
      'palette-row':
        'group mx-0.5 flex h-auto cursor-pointer items-center gap-3 rounded-lg border border-transparent px-3 py-2.5 text-left transition-colors data-[selected=true]:bg-menu-selected data-[selected=true]:text-foreground'
    },
    emphasis: { default: '', pinned: 'bg-muted/35' }
  },
  defaultVariants: { selection: 'default' }
})

export const commandSeparatorVariants = cva('', {
  variants: {
    variant: { default: '-mx-1 h-px bg-border', menu: menuSeparatorVariants() }
  },
  defaultVariants: { variant: 'default' }
})

export const commandInputVariants = cva('flex items-center bg-transparent px-3 py-1', {
  variants: {
    variant: {
      default: 'border-b border-border',
      framed: 'rounded-md border border-input',
      menu: 'h-8 border-b border-border bg-transparent px-2.5 py-0',
      pill: `${CONTROL_HEIGHT.sm} rounded-md border border-transparent bg-muted/70 px-2 py-0 transition-[background-color,border-color] focus-within:border-border focus-within:bg-background`,
      picker: `${CONTROL_HEIGHT.md} border-b border-border px-2.5 py-0`,
      palette:
        'rounded-lg border border-border/55 bg-muted/28 px-3 py-1 shadow-[inset_0_1px_0_rgba(255,255,255,0.04)]'
    }
  },
  defaultVariants: { variant: 'default' }
})
