import React from 'react'
import { cn } from '@/lib/class-names'
import { FOCUS_RING_CLASS } from '@/components/ui/flat-surface-classes'
import { useTranslate } from '@/i18n/use-translate'
import { ChevronIcon } from '@/components/sidebar-chats/sidebar-chat-icons'
import '@/i18n/ja-overrides-catalog'

export function SidebarListPager({
  hiddenCount,
  expanded,
  onToggle
}: Readonly<{ hiddenCount: number; expanded: boolean; onToggle: () => void }>): React.JSX.Element {
  const t = useTranslate()
  return (
    <button
      type="button"
      data-sidebar-pager=""
      onClick={onToggle}
      className={cn(
        'flex h-8 w-full cursor-default items-center rounded-[6px] pr-2 text-left text-[13px] leading-[18px] text-foreground-tertiary hover:bg-surface-hover active:bg-surface-pressed',
        FOCUS_RING_CLASS
      )}
    >
      <span className="flex h-8 w-[30px] shrink-0 items-center justify-center">
        <ChevronIcon className={cn('size-3', expanded ? '-rotate-90' : 'rotate-90')} />
      </span>
      {expanded
        ? t('overrides.sidebarChats.showLess', 'Show less')
        : t('overrides.sidebarChats.showMoreChats', 'Show {{n}} more', { n: hiddenCount })}
    </button>
  )
}
