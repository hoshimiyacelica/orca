import React from 'react'
import { cn } from '@/lib/class-names'
import { FOCUS_RING_CLASS } from '@/components/ui/flat-surface-classes'
import { useTranslate } from '@/i18n/use-translate'
import { SIDEBAR_SECTIONS } from '@/components/sidebar-chats/sidebar-chat-projections'
import type { SidebarListNode } from '@/components/sidebar-chats/sidebar-list-plan'
import '@/i18n/ja-overrides-catalog'

export function SidebarListSection({
  node,
  onToggle,
  children
}: Readonly<{
  node: Extract<SidebarListNode, { kind: 'section' }>
  onToggle: () => void
  children: React.ReactNode
}>): React.JSX.Element {
  const t = useTranslate()
  const definition = SIDEBAR_SECTIONS[node.id]
  return (
    <div data-sidebar-section={node.id} className="mt-2 flex flex-col first:mt-0">
      <button
        type="button"
        data-sidebar-section-header=""
        aria-expanded={node.open}
        onClick={onToggle}
        className={cn(
          'flex h-7 w-full cursor-default items-center gap-2 rounded-[6px] px-2 text-left text-[11px] leading-[14px] font-medium text-foreground-tertiary hover:text-muted-foreground',
          FOCUS_RING_CLASS
        )}
      >
        <span className="min-w-0 flex-1 truncate">{t(definition.labelKey, definition.label)}</span>
        {node.open ? null : <span className="tabular-nums">{node.rowCount}</span>}
      </button>
      {children}
    </div>
  )
}
