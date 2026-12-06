import * as React from 'react'
import { cva, type VariantProps } from 'class-variance-authority'

import { cn } from '@/lib/class-names'
import {
  CONTROL_HEIGHT,
  FIELD_SURFACE_CLASS,
  FOCUS_RING_CLASS,
  INVALID_CLASS
} from '@/components/ui/flat-surface-classes'
import { ImeInput } from '@/lib/text-input/ime/ime-text-field'

const inputVariants = cva('', {
  variants: {
    variant: {
      default: '',
      name: 'h-9.5 font-medium not-focus:text-ellipsis',
      identity: 'h-8 border-0 bg-transparent px-0 text-xl font-semibold shadow-none md:text-xl',
      code: 'font-mono text-xs md:text-xs',
      heading:
        'h-auto rounded-none border-0 border-b bg-transparent px-9 pt-1 pb-2 text-center text-2xl font-semibold shadow-none placeholder:font-medium focus-visible:border-foreground focus-visible:ring-0 md:text-2xl',
      sidebarSearch: 'bg-background/60 text-[13px] not-focus:text-ellipsis md:text-[13px]'
    },
    surface: {
      default: '',
      background: 'bg-background text-foreground placeholder:text-muted-foreground',
      embedded: 'h-auto border-0 bg-transparent px-0 text-sm shadow-none focus-visible:ring-0',
      inline: 'h-[1lh] rounded-none border-0 bg-transparent p-0 shadow-none focus-visible:ring-0'
    },
    density: {
      default: '',
      compact: `${CONTROL_HEIGHT.sm} pr-2 pl-2 text-xs md:text-xs`,
      row: 'text-settings-detail md:text-settings-detail'
    },
    inset: {
      default: '',
      leadingIcon: 'pl-8',
      sidebarSearchIcon: 'pl-[35px]',
      wideLeadingIcon: 'pl-11.25'
    },
    adornment: {
      none: '',
      trailing: 'pr-8',
      clearButton: 'pr-9',
      warningAndClear: 'pr-20',
      shortcut: 'pr-16 group-focus-within/rail-search:pr-8 @max-[40rem]/rail-page:pr-8',
      shortcutStatic: 'pr-16',
      shortcutAndClear: 'pr-16 @max-[40rem]/rail-page:pr-8'
    },
    focusFeedback: {
      default: '',
      border: 'focus-visible:ring-1 focus-visible:ring-ring',
      quiet: 'focus-visible:ring-0'
    }
  },
  defaultVariants: {
    variant: 'default',
    surface: 'default',
    density: 'default',
    inset: 'default',
    adornment: 'none',
    focusFeedback: 'default'
  }
})

const Input = React.forwardRef<
  HTMLInputElement,
  React.ComponentProps<'input'> & VariantProps<typeof inputVariants>
>(
  (
    { className, type, variant, surface, density, inset, adornment, focusFeedback, ...props },
    ref
  ) => {
    return (
      <ImeInput
        ref={ref}
        type={type}
        data-slot="input"
        className={cn(
          `${CONTROL_HEIGHT.md} w-full min-w-0 appearance-none rounded-md px-3 py-1 text-base transition-colors selection:bg-primary selection:text-primary-foreground file:inline-flex file:h-7 file:border-0 file:bg-transparent file:text-sm file:font-medium file:text-foreground disabled:pointer-events-none disabled:cursor-not-allowed disabled:opacity-50 md:text-sm`,
          FIELD_SURFACE_CLASS,
          FOCUS_RING_CLASS,
          INVALID_CLASS,
          inputVariants({
            variant,
            surface: surface ?? undefined,
            density,
            inset,
            adornment,
            focusFeedback
          }),
          className
        )}
        {...props}
      />
    )
  }
)

Input.displayName = 'Input'

export { Input }
