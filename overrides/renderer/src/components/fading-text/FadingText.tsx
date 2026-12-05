import React from 'react'
import { cn } from '@/lib/class-names'
import { useTextClipped } from '@/components/fading-text/use-text-clipped'

export function FadingText({
  className,
  children
}: {
  className?: string
  children: string
}): React.JSX.Element {
  const [attach, clipped] = useTextClipped()
  return (
    <span
      ref={attach}
      data-text-clipped={clipped}
      className={cn('min-w-0 overflow-hidden whitespace-nowrap', className)}
    >
      {children}
    </span>
  )
}
