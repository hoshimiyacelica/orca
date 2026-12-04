export const FLOATING_SURFACE_CLASS =
  'border border-border bg-popover text-popover-foreground shadow-none backdrop-blur-none'

export const FIELD_SURFACE_CLASS =
  'border border-input bg-secondary text-foreground shadow-none placeholder:text-muted-foreground'

export const FOCUS_RING_CLASS = 'outline-none focus-visible:ring-1 focus-visible:ring-ring'

export const INVALID_CLASS =
  'aria-invalid:border-destructive aria-invalid:ring-1 aria-invalid:ring-destructive/40'

export const ROW_HIGHLIGHT_CLASS =
  'focus:bg-accent focus:text-accent-foreground data-[highlighted]:bg-accent data-[highlighted]:text-accent-foreground'

export const OVERLAY_CLASS = 'bg-black/40 backdrop-blur-none'

export const CONTROL_HEIGHT = {
  regular: 'h-7',
  small: 'h-6',
  field: 'h-8'
} as const

export const ICON_CONTROL_SIZE = {
  regular: 'size-7',
  small: 'size-6'
} as const
