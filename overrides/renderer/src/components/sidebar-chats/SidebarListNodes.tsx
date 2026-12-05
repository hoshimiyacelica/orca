import React from 'react'
import { cn } from '@/lib/class-names'
import type { SidebarListNode } from '@/components/sidebar-chats/sidebar-list-plan'
import type { SidebarChatMarks } from '@/components/sidebar-chats/sidebar-chat-marks'
import type { SidebarSectionId } from '@/components/sidebar-chats/sidebar-chat-projections'
import type { SidebarProject } from '@/components/sidebar-chats/sidebar-chat-rows'
import {
  newChatActionOf,
  projectOfGroupKey
} from '@/components/sidebar-chats/sidebar-group-actions'
import { SidebarGroupHeader } from '@/components/sidebar-chats/SidebarGroupHeader'
import { SidebarListPager } from '@/components/sidebar-chats/SidebarListPager'
import { SidebarChatRow } from '@/components/sidebar-chats/SidebarChatRow'
import { SidebarListSection } from '@/components/sidebar-chats/SidebarListSection'

export type SidebarListContext = Readonly<{
  marks: SidebarChatMarks
  openRowKey: string | null
  jumpNumbers: ReadonlyMap<string, number>
  projectsById: ReadonlyMap<string, SidebarProject>
  onToggleSection: (id: SidebarSectionId) => void
  onToggleGroup: (id: string) => void
  onToggleExpanded: (id: string) => void
}>

const ELBOW_CLASS = {
  tall: 'before:h-[18px] after:top-[18px]',
  short: 'before:h-4 after:top-4'
} as const

function treeElbowOf(node: SidebarListNode): keyof typeof ELBOW_CLASS {
  return node.kind === 'row' && node.lines.second ? 'tall' : 'short'
}

function TreeItem({
  elbow,
  children
}: Readonly<{ elbow: keyof typeof ELBOW_CLASS; children: React.ReactNode }>): React.JSX.Element {
  return (
    <div
      className={cn(
        'relative pl-4 before:absolute before:top-0 before:left-0 before:w-4 before:rounded-bl-[6px] before:border-b before:border-l before:border-(--tree-line) after:absolute after:-bottom-0.5 after:left-0 after:border-l after:border-(--tree-line) last:after:hidden',
        ELBOW_CLASS[elbow]
      )}
    >
      {children}
    </div>
  )
}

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

function treeKeyOf(node: SidebarListNode): string {
  switch (node.kind) {
    case 'group':
      return node.group.id
    case 'row':
      return node.row.key
    case 'pager':
      return `${node.groupId}:pager`
    case 'section':
      return node.id
  }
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
            return (
              <div key={node.group.id} data-sidebar-group={node.group.id} className="flex flex-col">
                <SidebarGroupHeader
                  node={node}
                  project={projectOfGroupKey(node.group.key, context.projectsById)}
                  onToggle={() => context.onToggleGroup(node.group.id)}
                  onNewChat={newChatActionOf(node.group.key, context.projectsById)}
                />
                <CollapsibleRegion open={node.open}>
                  <div className="ml-[15px] flex flex-col gap-0.5">
                    {node.children.map((child) => (
                      <TreeItem key={treeKeyOf(child)} elbow={treeElbowOf(child)}>
                        <SidebarListNodes nodes={[child]} context={context} />
                      </TreeItem>
                    ))}
                  </div>
                </CollapsibleRegion>
              </div>
            )
          case 'pager':
            return (
              <SidebarListPager
                key={`${node.groupId}:pager`}
                hiddenCount={node.hiddenCount}
                expanded={node.expanded}
                onToggle={() => context.onToggleExpanded(node.groupId)}
              />
            )
        }
      })}
    </>
  )
}
