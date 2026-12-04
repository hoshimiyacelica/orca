export const FLOATING_SURFACE_CLASS =
  'border border-[#ffffff0d] bg-popover text-popover-foreground backdrop-blur-[16px] shadow-[0_12px_32px_#00000080]'

export const FIELD_SURFACE_CLASS =
  'bg-secondary text-foreground shadow-none placeholder:text-muted-foreground'

export const DIALOG_SURFACE_CLASS =
  'bg-popover text-popover-foreground shadow-none backdrop-blur-none'

export const FOCUS_RING_CLASS = 'outline-none focus-visible:ring-2 focus-visible:ring-ring'

export const INVALID_CLASS = 'aria-invalid:ring-2 aria-invalid:ring-destructive/60'

export const ROW_HIGHLIGHT_CLASS =
  'focus:bg-surface-hover focus:text-accent-foreground focus-visible:bg-menu-selected data-[highlighted]:bg-surface-hover data-[highlighted]:text-accent-foreground data-[highlighted]:focus-visible:bg-menu-selected'

export const OVERLAY_CLASS = 'bg-black/40 backdrop-blur-none'

export const CONTROL_HEIGHT = {
  sm: 'h-7',
  md: 'h-8',
  lg: 'h-10'
} as const

export const ICON_CONTROL_SIZE = {
  sm: 'size-7'
} as const
