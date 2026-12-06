'use client'

import * as React from 'react'
import * as HoverCardPrimitive from 'radix-ui/hover-card'
import { useControllableState } from 'radix-ui/internal'
import { cva, type VariantProps } from 'class-variance-authority'

import { useInsidePopover } from '@/components/ui/popover-layer-context'
import { usePortalContainer } from '@/components/ui/portal-container-context'
import { cn } from '@/lib/class-names'
import { FLOATING_SURFACE_CLASS } from '@/components/ui/flat-surface-classes'

const HoverCardInteractionContext = React.createContext({
  dismiss: () => {},
  reset: () => {}
})

function HoverCard({
  open: controlledOpen,
  defaultOpen,
  onOpenChange,
  ...props
}: React.ComponentProps<typeof HoverCardPrimitive.Root>) {
  const [open, setOpen] = useControllableState({
    prop: controlledOpen,
    defaultProp: defaultOpen ?? false,
    onChange: onOpenChange,
    caller: 'HoverCard'
  })
  const blocked = React.useRef(false)
  const dismiss = React.useCallback(() => {
    blocked.current = true
    setOpen(false)
  }, [setOpen])
  const reset = React.useCallback(() => {
    blocked.current = false
  }, [])
  const interaction = React.useMemo(() => ({ dismiss, reset }), [dismiss, reset])
  return (
    <HoverCardInteractionContext value={interaction}>
      <HoverCardPrimitive.Root
        data-slot="hover-card"
        {...props}
        open={open}
        onOpenChange={(next) => {
          if (!next || !blocked.current) {
            setOpen(next)
          }
        }}
      />
    </HoverCardInteractionContext>
  )
}

function HoverCardTrigger({
  onPointerDown,
  onPointerLeave,
  onContextMenu,
  onFocus,
  onBlur,
  ...props
}: React.ComponentProps<typeof HoverCardPrimitive.Trigger>) {
  const { dismiss, reset } = React.useContext(HoverCardInteractionContext)
  return (
    <HoverCardPrimitive.Trigger
      data-slot="hover-card-trigger"
      {...props}
      onPointerDown={(event) => {
        onPointerDown?.(event)
        dismiss()
      }}
      onContextMenu={(event) => {
        onContextMenu?.(event)
        dismiss()
      }}
      onPointerLeave={(event) => {
        onPointerLeave?.(event)
        reset()
      }}
      onFocus={(event) => {
        onFocus?.(event)
        if (!(event.target instanceof Element && event.target.matches(':focus-visible'))) {
          event.preventDefault()
        }
      }}
      onBlur={(event) => {
        onBlur?.(event)
        reset()
      }}
    />
  )
}

const hoverCardContentVariants = cva('', {
  variants: {
    variant: {
      default: 'w-64 p-4',
      'workspace-details':
        'w-[360px] max-w-[calc(100vw-2rem)] max-h-[28rem] overflow-y-auto p-3 text-xs scrollbar-sleek',
      'row-details':
        'max-h-(--radix-hover-card-content-available-height) w-64 overflow-y-auto p-2.5 text-xs leading-4 [overflow-wrap:anywhere]'
    },
    motion: {
      default: '',
      none: ''
    }
  },
  defaultVariants: { variant: 'default', motion: 'default' }
})

function HoverCardContent({
  className,
  variant,
  motion,
  align = 'center',
  sideOffset = 4,
  ...props
}: React.ComponentProps<typeof HoverCardPrimitive.Content> &
  VariantProps<typeof hoverCardContentVariants>) {
  const insidePopover = useInsidePopover()
  return (
    <HoverCardPrimitive.Portal
      data-slot="hover-card-portal"
      container={usePortalContainer() ?? undefined}
    >
      <HoverCardPrimitive.Content
        data-slot="hover-card-content"
        align={align}
        sideOffset={sideOffset}
        className={cn(
          'z-50 origin-(--radix-hover-card-content-transform-origin) rounded-md outline-hidden',
          insidePopover && 'z-[70]',
          FLOATING_SURFACE_CLASS,
          hoverCardContentVariants({ variant, motion }),
          className
        )}
        {...props}
      />
    </HoverCardPrimitive.Portal>
  )
}

export { HoverCard, HoverCardTrigger, HoverCardContent }
