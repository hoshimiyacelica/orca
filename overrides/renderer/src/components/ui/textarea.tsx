import * as React from 'react'
import { cva, type VariantProps } from 'class-variance-authority'

import { cn } from '@/lib/class-names'
import {
  FIELD_SURFACE_CLASS,
  FOCUS_RING_CLASS,
  INVALID_CLASS
} from '@/components/ui/flat-surface-classes'
import { ImeTextarea } from '@/lib/text-input/ime/ime-text-field'

const textareaVariants = cva('', {
  variants: {
    variant: {
      default: '',
      code: 'font-mono',
      cell: 'h-full min-h-0 resize-none rounded-none border-0 px-2 py-0 font-mono text-xs shadow-none md:text-xs focus-visible:ring-1 focus-visible:ring-inset',
      composite:
        'resize-none rounded-none border-0 p-0 font-mono text-xs leading-5 shadow-none md:text-xs focus-visible:ring-0'
    }
  },
  defaultVariants: { variant: 'default' }
})

const Textarea = React.forwardRef<
  HTMLTextAreaElement,
  React.ComponentProps<'textarea'> & VariantProps<typeof textareaVariants>
>(({ className, variant, ...props }, ref) => {
  return (
    <ImeTextarea
      ref={ref}
      data-slot="textarea"
      className={cn(
        'scrollbar-sleek min-h-16 w-full min-w-0 rounded-md px-3 py-2 text-base transition-colors disabled:pointer-events-none disabled:cursor-not-allowed disabled:opacity-50 md:text-sm',
        FIELD_SURFACE_CLASS,
        FOCUS_RING_CLASS,
        INVALID_CLASS,
        textareaVariants({ variant }),
        className
      )}
      {...props}
    />
  )
})

Textarea.displayName = 'Textarea'

export { Textarea }
