import * as React from 'react'
import { cva, type VariantProps } from 'class-variance-authority'
import * as Slot from 'radix-ui/slot'

import { cn } from '@/lib/class-names'
import {
  CONTROL_HEIGHT,
  FOCUS_RING_CLASS,
  ICON_CONTROL_SIZE,
  INVALID_CLASS
} from '@/components/ui/flat-surface-classes'

const outlineButtonClasses =
  'border border-input bg-background text-foreground hover:bg-accent hover:text-accent-foreground'

const ghostHoverClasses =
  'hover:bg-surface-hover hover:text-accent-foreground active:bg-surface-pressed'

const mutedGhostButtonClasses = `text-muted-foreground ${ghostHoverClasses}`

const disabledOnAccentButtonClasses =
  'disabled:bg-accent disabled:text-muted-foreground disabled:opacity-100 disabled:hover:bg-accent disabled:hover:text-muted-foreground'

const insetFocusRingClasses =
  'focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring'

const buttonVariants = cva(
  `inline-flex shrink-0 items-center justify-center gap-2 rounded-md cursor-pointer text-sm font-medium whitespace-nowrap transition-[color,background-color,opacity] ${FOCUS_RING_CLASS} disabled:pointer-events-none disabled:opacity-50 aria-disabled:opacity-50 ${INVALID_CLASS} [&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-4`,
  {
    variants: {
      variant: {
        default: 'bg-primary text-primary-foreground hover:bg-primary/90',
        destructive: 'bg-destructive text-destructive-foreground hover:bg-destructive/90',
        outline: outlineButtonClasses,
        'orchestration-tab': `${outlineButtonClasses} border-border bg-card text-card-foreground`,
        'outline-strong': `${outlineButtonClasses} border-muted-foreground/75`,
        secondary: 'bg-secondary text-secondary-foreground hover:bg-secondary/80',
        'secondary-pill':
          'bg-[color-mix(in_srgb,var(--secondary),var(--secondary-foreground)_4.5%)] text-secondary-foreground hover:bg-[color-mix(in_srgb,var(--secondary),var(--secondary-foreground)_10.5%)] dark:bg-[color-mix(in_srgb,var(--secondary),var(--secondary-foreground)_6.5%)] dark:hover:bg-[color-mix(in_srgb,var(--secondary),var(--secondary-foreground)_11.5%)]',
        'theme-accent':
          'bg-theme-accent-fill text-theme-accent-foreground hover:bg-theme-accent-fill-hover',
        ghost: ghostHoverClasses,
        'ghost-muted': mutedGhostButtonClasses,
        'ghost-muted-inset': `${mutedGhostButtonClasses} ${insetFocusRingClasses}`,
        'ghost-muted-destructive':
          'text-muted-foreground hover:bg-surface-hover hover:text-destructive active:bg-surface-pressed',
        'ghost-muted-disclosure': `${mutedGhostButtonClasses} aria-expanded:bg-surface-hover aria-expanded:text-accent-foreground`,
        'ghost-on-accent': `text-accent-foreground hover:bg-foreground/10 ${disabledOnAccentButtonClasses}`,
        'ghost-on-accent-inset': `text-accent-foreground hover:bg-foreground/10 ${disabledOnAccentButtonClasses} ${insetFocusRingClasses}`,
        'outline-on-accent': `${outlineButtonClasses} hover:bg-foreground/5 ${disabledOnAccentButtonClasses} disabled:border-border`,
        disclosure: `text-xs focus-visible:ring-inset ${ghostHoverClasses}`,
        'ghost-inset': `${ghostHoverClasses} transition-colors ${insetFocusRingClasses}`,
        'muted-field-icon':
          'text-muted-foreground hover:bg-foreground/[0.08] hover:text-foreground focus-visible:bg-foreground/[0.08] focus-visible:text-foreground aria-expanded:bg-foreground/[0.08] aria-expanded:text-foreground data-[state=open]:bg-foreground/[0.08] data-[state=open]:text-foreground aria-pressed:bg-foreground/15 aria-pressed:text-foreground data-[active=true]:bg-foreground/15 data-[active=true]:text-foreground',
        'queued-head-steer':
          'hover:bg-surface-hover hover:text-accent-foreground [[data-native-chat-root]:has([data-native-chat-steer-preview=steer-queued])_&]:bg-primary [[data-native-chat-root]:has([data-native-chat-steer-preview=steer-queued])_&]:text-primary-foreground',
        link: 'text-primary underline-offset-4 hover:underline',
        'link-underlined': 'font-normal text-foreground underline underline-offset-2',
        'link-muted':
          'text-muted-foreground underline-offset-4 hover:text-foreground hover:underline',
        'link-quiet': 'font-normal text-foreground underline-offset-4 hover:underline',
        'destructive-link': 'text-destructive underline-offset-4 hover:underline',
        'menu-launch':
          'min-w-0 flex-1 justify-start rounded-l-[7px] rounded-r-none text-foreground',
        'menu-segment': 'rounded-l-none border-l border-border',
        'menu-segment-flush': 'rounded-l-none',
        'pane-title': 'pane-title-split-trigger',
        'pane-title-close': 'pane-title-close',
        'ghost-destructive': 'text-destructive hover:bg-destructive/10 hover:text-destructive',
        'warning-link': 'text-status-warning-foreground underline-offset-4 hover:underline',
        'theme-accent-link': `text-theme-accent underline-offset-4 hover:underline focus:underline ${insetFocusRingClasses}`,
        'chat-tool':
          'text-chat-foreground-faint hover:bg-surface-hover hover:text-chat-foreground active:bg-surface-pressed aria-expanded:bg-surface-hover aria-expanded:text-chat-foreground aria-pressed:bg-theme-accent/16 aria-pressed:text-theme-accent aria-pressed:hover:bg-theme-accent/22 aria-pressed:hover:text-theme-accent',
        'media-note':
          'bg-media-note text-media-note-foreground hover:bg-media-note-hover focus-visible:ring-media-note-ring',
        'media-tool':
          'border border-media-paper-border bg-media-paper text-media-paper-foreground hover:bg-media-paper-hover focus-visible:ring-media-note-ring aria-disabled:border-transparent aria-disabled:bg-transparent aria-disabled:text-media-canvas-foreground',
        'media-paper':
          'border border-media-paper-border bg-media-paper text-media-paper-foreground hover:bg-media-paper-hover focus-visible:ring-media-note/50',
        'media-paper-ghost':
          'text-media-paper-muted hover:bg-media-paper-hover hover:text-media-paper-foreground focus-visible:ring-media-note/50',
        merge: 'bg-workspace-status-review text-background hover:bg-workspace-status-review/90',
        'destructive-chip':
          'border border-destructive/40 bg-destructive/10 text-destructive hover:bg-destructive/15 hover:text-destructive',
        'sidebar-chip':
          'text-muted-foreground hover:text-worktree-sidebar-foreground aria-expanded:text-worktree-sidebar-foreground focus-visible:ring-1 focus-visible:ring-inset focus-visible:ring-worktree-sidebar-ring',
        'sidebar-chip-filled':
          'bg-worktree-sidebar-foreground/8 text-worktree-sidebar-foreground hover:bg-worktree-sidebar-foreground/14 focus-visible:ring-1 focus-visible:ring-inset focus-visible:ring-worktree-sidebar-ring dark:bg-worktree-sidebar-foreground/10 dark:hover:bg-worktree-sidebar-foreground/16'
      },
      size: {
        default: `${CONTROL_HEIGHT.sm} px-2.5 has-[>svg]:px-2`,
        xs: `${CONTROL_HEIGHT.sm} gap-1 rounded-md px-2 text-xs has-[>svg]:px-1.5 [&_svg:not([class*='size-'])]:size-3`,
        'xs-notice': `${CONTROL_HEIGHT.sm} gap-1 rounded-sm px-2.5 text-[13px]`,
        'sm-notice': `${CONTROL_HEIGHT.md} gap-1.5 rounded-[9px] px-3 text-[13px] font-semibold`,
        'xs-compact':
          "h-5 gap-1 rounded-md px-1.5 py-0.5 text-xs [&_svg:not([class*='size-'])]:size-3",
        inlineText:
          "h-auto gap-1 rounded-sm p-0 align-baseline text-xs [&_svg:not([class*='size-'])]:size-3",
        inlineInherit:
          "h-auto gap-1 rounded-sm p-0 align-baseline text-[length:inherit] leading-[inherit] [&_svg:not([class*='size-'])]:size-3",
        inline: `${CONTROL_HEIGHT.sm} gap-1 px-0 has-[>svg]:px-0`,
        inlineChip: `${CONTROL_HEIGHT.sm} gap-1 px-1.5`,
        sm: `${CONTROL_HEIGHT.sm} gap-1.5 rounded-md px-2 text-xs has-[>svg]:px-1.5`,
        toolbar: `${CONTROL_HEIGHT.sm} gap-1.5 rounded-md px-2.5 text-xs has-[>svg]:px-2`,
        'responsive-sm': `${CONTROL_HEIGHT.sm} gap-1.5 rounded-md px-2 text-xs has-[>svg]:px-1.5 @max-xs:gap-1 @max-xs:px-1.5 @max-xs:has-[>svg]:px-1.5`,
        pill: `${CONTROL_HEIGHT.sm} gap-1.5 rounded-full px-3 text-xs [&_svg:not([class*='size-'])]:size-3`,
        'send-notes': `${CONTROL_HEIGHT.sm} gap-1.5 rounded-md px-2.5 text-xs font-medium has-[>svg]:px-2.5`,
        'send-notes-sm': `${CONTROL_HEIGHT.sm} gap-1.5 rounded-md px-2.5 text-xs font-medium has-[>svg]:px-2.5`,
        menu: `${CONTROL_HEIGHT.sm} gap-2 px-2 py-1 text-xs leading-5`,
        'menu-launch': `${CONTROL_HEIGHT.lg} gap-2 px-2 text-[13px] leading-4`,
        lg: `${CONTROL_HEIGHT.lg} rounded-md px-6 has-[>svg]:px-4`,
        icon: ICON_CONTROL_SIZE.sm,
        'icon-xs': `${ICON_CONTROL_SIZE.sm} rounded-md [&_svg:not([class*='size-'])]:size-3`,
        'icon-xs-round': `${ICON_CONTROL_SIZE.sm} rounded-full [&_svg:not([class*='size-'])]:size-3`,
        'icon-sm': ICON_CONTROL_SIZE.sm,
        'icon-toolbar': `${ICON_CONTROL_SIZE.sm} rounded-md`,
        'icon-round': 'size-8 rounded-full pointer-coarse:size-10',
        'icon-round-compact': `${ICON_CONTROL_SIZE.sm} rounded-full pointer-coarse:size-8`,
        'icon-lg': 'size-10',
        chip: "h-4 gap-0.5 rounded px-0.5 text-[10px] leading-none has-[>svg]:px-0.5 [&_svg:not([class*='size-'])]:size-2.5",
        'chip-padded':
          "h-4 gap-1 rounded px-1.5 text-[10px] leading-none has-[>svg]:px-1.5 [&_svg:not([class*='size-'])]:size-2.5",
        'chip-flush':
          "h-4 gap-1 rounded px-0 text-[10px] leading-none has-[>svg]:px-0 [&_svg:not([class*='size-'])]:size-2.5"
      }
    },
    defaultVariants: {
      variant: 'default',
      size: 'default'
    }
  }
)

const Button = React.forwardRef<
  HTMLButtonElement,
  React.ComponentProps<'button'> &
    VariantProps<typeof buttonVariants> & {
      asChild?: boolean
    }
>(function Button(
  { className, variant = 'default', size = 'default', asChild = false, ...props },
  ref
) {
  const Comp = asChild ? Slot.Root : 'button'

  return (
    <Comp
      ref={ref}
      data-slot="button"
      data-variant={variant}
      data-size={size}
      className={cn(buttonVariants({ variant, size, className }))}
      {...props}
    />
  )
})

export { Button, buttonVariants }
