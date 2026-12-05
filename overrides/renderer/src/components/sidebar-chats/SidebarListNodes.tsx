import React from 'react'
import { cn } from '@/lib/class-names'
import type { SidebarListNode } from '@/components/sidebar-chats/sidebar-list-plan'
import type { SidebarChatMarks } from '@/components/sidebar-chats/sidebar-chat-marks'
import type { SidebarSectionId } from '@/components/sidebar-chats/sidebar-chat-projections'
import { SidebarChatRow } from '@/components/sidebar-chats/SidebarChatRow'
import { SidebarListSection } from '@/components/sidebar-chats/SidebarListSection'

export type SidebarListContext = Readonly<{
  marks: SidebarChatMarks
  openRowKey: string | null
  jumpNumbers: ReadonlyMap<string, number>
  onToggleSection: (id: SidebarSectionId) => void
}>

export function CollapsibleRegion({
  open,
  children
}: Readonly<{ open: boolean; children: React.ReactNode }>): React.JSX.Element {
  return (
    <div
      inert={!open || undefined}
      className={cn(
        'grid transition-[grid-template-rows,opacity] duration-200 ease-[cubic-bezier(0.25,1,0.5,1)] motion-reduce:transition-none',
        open ? 'grid-rows-[1fr] opacity-100' : 'grid-rows-[0fr] opacity-0'
      )}
    >
      <div className="min-h-0 overflow-hidden">{children}</div>
    </div>
  )
}

export function SidebarListNodes({
  nodes,
  context
}: Readonly<{
  nodes: readonly SidebarListNode[]
  context: SidebarListContext
}>): React.JSX.Element {
  return (
    <>
      {nodes.map((node) => {
        switch (node.kind) {
          case 'section':
            return (
              <SidebarListSection
                key={node.id}
                node={node}
                onToggle={() => context.onToggleSection(node.id)}
              >
                <CollapsibleRegion open={node.open}>
                  <div className="flex flex-col gap-0.5">
                    <SidebarListNodes nodes={node.children} context={context} />
                  </div>
                </CollapsibleRegion>
              </SidebarListSection>
            )
          case 'row':
            return (
              <SidebarChatRow
                key={node.row.key}
                row={node.row}
                lines={node.lines}
                open={node.row.key === context.openRowKey}
                completed={node.completed}
                jump={context.jumpNumbers.get(node.row.key)}
                marks={context.marks}
              />
            )
          case 'group':
          case 'pager':
            return null
        }
      })}
    </>
  )
}
