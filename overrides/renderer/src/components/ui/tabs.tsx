'use client'

import * as React from 'react'
import { cva, type VariantProps } from 'class-variance-authority'
import * as TabsPrimitive from 'radix-ui/tabs'

import { cn } from '@/lib/class-names'
import { FOCUS_RING_CLASS } from '@/components/ui/flat-surface-classes'

function Tabs({
  className,
  orientation = 'horizontal',
  ...props
}: React.ComponentProps<typeof TabsPrimitive.Root>) {
  return (
    <TabsPrimitive.Root
      data-slot="tabs"
      data-orientation={orientation}
      orientation={orientation}
      className={cn('group/tabs flex gap-2 data-[orientation=horizontal]:flex-col', className)}
      {...props}
    />
  )
}

const tabsListVariants = cva(
  'group/tabs-list inline-flex w-fit items-center justify-center rounded-lg p-[3px] text-muted-foreground group-data-[orientation=vertical]/tabs:h-fit group-data-[orientation=vertical]/tabs:flex-col data-[variant=line]:rounded-none',
  {
    variants: {
      variant: {
        default: 'bg-transparent',
        line: 'gap-1 bg-transparent'
      },
      size: {
        default: 'group-data-[orientation=horizontal]/tabs:h-7',
        sm: 'group-data-[orientation=horizontal]/tabs:h-7',
        segmented: 'p-0.5 group-data-[orientation=horizontal]/tabs:h-7',
        header: 'gap-4 p-0 group-data-[orientation=horizontal]/tabs:h-full'
      }
    },
    defaultVariants: {
      variant: 'default',
      size: 'default'
    }
  }
)

function TabsList({
  className,
  variant = 'default',
  size = 'default',
  ...props
}: React.ComponentProps<typeof TabsPrimitive.List> & VariantProps<typeof tabsListVariants>) {
  return (
    <TabsPrimitive.List
      data-slot="tabs-list"
      data-variant={variant}
      data-size={size}
      className={cn(tabsListVariants({ variant, size }), className)}
      {...props}
    />
  )
}

function TabsTrigger({ className, ...props }: React.ComponentProps<typeof TabsPrimitive.Trigger>) {
  return (
    <TabsPrimitive.Trigger
      data-slot="tabs-trigger"
      className={cn(
        FOCUS_RING_CLASS,
        "relative inline-flex h-[calc(100%-1px)] flex-1 items-center justify-center gap-1.5 rounded-md border border-transparent px-2 py-1 text-sm font-medium whitespace-nowrap text-foreground/60 transition-all group-data-[orientation=vertical]/tabs:w-full group-data-[orientation=vertical]/tabs:justify-start hover:text-foreground disabled:pointer-events-none disabled:opacity-50 shadow-none [&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-4",
        'group-data-[variant=line]/tabs-list:bg-transparent group-data-[variant=line]/tabs-list:data-[state=active]:bg-transparent',
        'group-data-[size=default]/tabs-list:py-0 group-data-[size=default]/tabs-list:text-[13px]',
        'group-data-[size=sm]/tabs-list:gap-1 group-data-[size=sm]/tabs-list:text-xs',
        'group-data-[size=segmented]/tabs-list:h-6 group-data-[size=segmented]/tabs-list:text-xs',
        'group-data-[size=header]/tabs-list:h-full group-data-[size=header]/tabs-list:flex-none group-data-[size=header]/tabs-list:border-0 group-data-[size=header]/tabs-list:px-0 group-data-[size=header]/tabs-list:py-0 group-data-[size=header]/tabs-list:text-xs group-data-[size=header]/tabs-list:font-normal group-data-[size=header]/tabs-list:data-[state=active]:font-medium group-data-[size=header]/tabs-list:group-data-[orientation=horizontal]/tabs:after:bottom-[-1px]',
        'data-[state=active]:bg-surface-selected data-[state=active]:text-foreground',
        'after:absolute after:bg-foreground after:opacity-0 after:transition-opacity group-data-[orientation=horizontal]/tabs:after:inset-x-0 group-data-[orientation=horizontal]/tabs:after:bottom-[-5px] group-data-[orientation=horizontal]/tabs:after:h-0.5 group-data-[orientation=vertical]/tabs:after:inset-y-0 group-data-[orientation=vertical]/tabs:after:-right-1 group-data-[orientation=vertical]/tabs:after:w-0.5 group-data-[variant=line]/tabs-list:data-[state=active]:after:opacity-100',
        className
      )}
      {...props}
    />
  )
}

function TabsContent({ className, ...props }: React.ComponentProps<typeof TabsPrimitive.Content>) {
  return (
    <TabsPrimitive.Content
      data-slot="tabs-content"
      className={cn('flex-1 outline-none', className)}
      {...props}
    />
  )
}

export { Tabs, TabsList, TabsTrigger, TabsContent, tabsListVariants }
