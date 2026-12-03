import React from 'react'
import { cn } from '@/lib/class-names'
import type {
  SidebarChatChild,
  SidebarChatRow as SidebarChatRowModel
} from '@/components/sidebar-chats/sidebar-chat-rows'
import type { SidebarChatMarks } from '@/components/sidebar-chats/sidebar-chat-marks'
import { SidebarChatStatusGlyph } from '@/components/sidebar-chats/SidebarChatStatusGlyph'
import { AgentMark } from '@/components/sidebar-chats/sidebar-chat-icons'
import { openSidebarChat } from '@/components/sidebar-chats/open-sidebar-chat'
import {
  activateOnKey,
  ChildrenChip,
  isEmphasized,
  JumpBadge,
  RowActions
} from '@/components/sidebar-chats/sidebar-chat-row-parts'

const PROJECT_CHILD_STEM_LEFT = 38

function ChildThreadRow({
  parent,
  child,
  last,
  jump
}: {
  parent: SidebarChatRowModel
  child: SidebarChatChild
  last: boolean
  jump: number | undefined
}): React.JSX.Element {
  const open = (): void => {
    openSidebarChat(parent.address)
  }
  return (
    <div className="tw crow">
      {last ? (
        <span
          className="stem"
          style={{
            left: PROJECT_CHILD_STEM_LEFT,
            top: -1,
            width: 14,
            height: 15,
            borderLeft: '1px solid',
            borderBottom: '1px solid',
            borderBottomLeftRadius: 6
          }}
        />
      ) : (
        <span
          className="stem"
          style={{ left: PROJECT_CHILD_STEM_LEFT, top: -1, bottom: -1, borderLeft: '1px solid' }}
        />
      )}
      <div
        role="button"
        tabIndex={0}
        data-hc={child.key}
        data-sidebar-chat-child=""
        className={cn('tr', isEmphasized(child) && 'em')}
        style={{ paddingLeft: 56 }}
        onClick={open}
        onKeyDown={(event) => activateOnKey(event, open)}
      >
        <AgentMark agent={child.agent} />
        <span className="tx">{child.title}</span>
        <span className="tail">
          <JumpBadge number={jump} />
          <span className="stslot">
            <SidebarChatStatusGlyph state={child.state} />
          </span>
        </span>
      </div>
    </div>
  )
}

export const SidebarChatRow = React.memo(function SidebarChatRow({
  row,
  open,
  marks,
  childrenOpen,
  onToggleChildren,
  jumpNumbers
}: {
  row: SidebarChatRowModel
  open: boolean
  marks: SidebarChatMarks
  childrenOpen: boolean
  onToggleChildren: (rowKey: string) => void
  jumpNumbers: ReadonlyMap<string, number>
}): React.JSX.Element {
  const openChat = (): void => {
    openSidebarChat(row.address)
  }
  const hasChildren = row.children.length > 0
  return (
    <>
      <div className="tw">
        {hasChildren && childrenOpen ? (
          <span
            className="stem"
            style={{ left: PROJECT_CHILD_STEM_LEFT, top: 23, bottom: -3, borderLeft: '1px solid' }}
          />
        ) : null}
        {hasChildren ? (
          <ChildrenChip
            count={row.children.length}
            open={childrenOpen}
            onToggle={() => onToggleChildren(row.key)}
            style={{ left: 10, top: 5 }}
          />
        ) : null}
        <div
          role="button"
          tabIndex={0}
          data-hc={row.key}
          data-sidebar-chat-row=""
          data-current={open ? 'true' : undefined}
          aria-current={open ? 'page' : undefined}
          className={cn('tr', isEmphasized(row) && 'em')}
          onClick={openChat}
          onKeyDown={(event) => activateOnKey(event, openChat)}
        >
          <AgentMark agent={row.agent} />
          <span className="tx">{row.title}</span>
          <span className="tail">
            <JumpBadge number={jumpNumbers.get(row.key)} />
            <span className="stslot">
              <SidebarChatStatusGlyph state={row.state} />
            </span>
            <RowActions row={row} settled={false} marks={marks} />
          </span>
        </div>
      </div>
      {hasChildren && childrenOpen
        ? row.children.map((child, index) => (
            <ChildThreadRow
              key={child.key}
              parent={row}
              child={child}
              last={index === row.children.length - 1}
              jump={jumpNumbers.get(child.key)}
            />
          ))
        : null}
    </>
  )
})
