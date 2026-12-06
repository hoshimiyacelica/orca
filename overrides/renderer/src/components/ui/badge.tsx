import * as React from 'react'
import { cva, type VariantProps } from 'class-variance-authority'
import * as Slot from 'radix-ui/slot'

import { cn } from '@/lib/class-names'
import { FOCUS_RING_CLASS, INVALID_CLASS } from '@/components/ui/flat-surface-classes'

const badgeVariants = cva(
  `inline-flex h-6 w-fit shrink-0 items-center justify-center gap-1 overflow-hidden rounded-full border border-transparent px-2 py-0 text-xs font-medium whitespace-nowrap transition-colors ${FOCUS_RING_CLASS} ${INVALID_CLASS} [&>svg]:pointer-events-none [&>svg]:size-3`,
  {
    variants: {
      variant: {
        default: 'bg-primary text-primary-foreground [a&]:hover:bg-primary/90',
        secondary: 'bg-secondary text-secondary-foreground [a&]:hover:bg-secondary/90',
        dot: 'bg-secondary text-foreground border-border',
        destructive: 'bg-destructive text-destructive-foreground [a&]:hover:bg-destructive/90',
        outline:
          'border-border text-foreground [a&]:hover:bg-accent [a&]:hover:text-accent-foreground',
        compactOutline:
          'border-border text-2xs text-foreground [a&]:hover:bg-accent [a&]:hover:text-accent-foreground',
        compactMuted: 'border-border text-2xs text-muted-foreground',
        compactSubtle: 'border-border/70 text-2xs text-muted-foreground',
        ghost: '[a&]:hover:bg-accent [a&]:hover:text-accent-foreground',
        link: 'h-auto py-0.5 text-primary underline-offset-4 [a&]:hover:underline',
        hostContext:
          'h-4 rounded border-border bg-[var(--host-badge,var(--accent))] px-1.5 py-0 text-[10px] leading-3.5 text-[var(--host-badge-foreground,var(--muted-foreground))]',
        referenceLabel: 'h-3.5 border-border px-1 py-0 text-3xs font-normal text-muted-foreground',
        paneLabel:
          'h-4 border-current/30 px-1.5 py-0 align-[1px] text-3xs font-semibold tracking-wider uppercase',
        accountTag:
          'h-4 gap-1 rounded border-transparent bg-foreground px-1.5 py-0 text-3xs font-semibold leading-none text-background',
        accountRuntimeTag:
          'h-4 rounded border-border px-1.5 text-3xs leading-none text-foreground/70',
        accountAttentionTag:
          'h-4 rounded bg-destructive px-1.5 text-3xs leading-none text-destructive-foreground',
        warning:
          'border-status-warning-border bg-status-warning-background text-status-warning-text',
        promptPill:
          'h-auto max-w-full border-border bg-secondary px-1.5 py-0 align-baseline text-muted-foreground data-[selected=true]:ring-1 data-[selected=true]:ring-ring data-[muted=true]:border-dashed data-[muted=true]:opacity-70',
        comingSoon: 'border-border font-normal text-muted-foreground',
        chatSender:
          'h-5 max-w-full border-chat-user-border px-2 text-2xs font-normal text-chat-foreground-faint [button&]:cursor-pointer [button&]:hover:bg-accent',
        chatContextSender:
          'h-5 max-w-full border-dashed border-chat-user-border px-2 text-2xs font-normal text-chat-foreground-faint'
      }
    },
    defaultVariants: {
      variant: 'default'
    }
  }
)

function Badge({
  className,
  variant = 'default',
  asChild = false,
  ...props
}: React.ComponentProps<'span'> & VariantProps<typeof badgeVariants> & { asChild?: boolean }) {
  const Comp = asChild ? Slot.Root : 'span'

  return (
    <Comp
      data-slot="badge"
      data-variant={variant}
      className={cn(badgeVariants({ variant }), className)}
      {...props}
    />
  )
}

export { Badge, badgeVariants }
