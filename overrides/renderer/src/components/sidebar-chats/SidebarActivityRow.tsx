import React from 'react'
import { cn } from '@/lib/class-names'
import type { SidebarChatRow } from '@/components/sidebar-chats/sidebar-chat-rows'
import type { SidebarChatMarks } from '@/components/sidebar-chats/sidebar-chat-marks'
import { SidebarChatStatusGlyph } from '@/components/sidebar-chats/SidebarChatStatusGlyph'
import { AgentMark, BranchIcon, FolderIcon } from '@/components/sidebar-chats/sidebar-chat-icons'
import { openSidebarChat } from '@/components/sidebar-chats/open-sidebar-chat'
import {
  activateOnKey,
  ChildrenChip,
  isEmphasized,
  JumpBadge,
  RowActions
} from '@/components/sidebar-chats/sidebar-chat-row-parts'

const ACTIVITY_STEM_LEFT = 16

export const SidebarActivityRow = React.memo(function SidebarActivityRow({
  row,
  projectName,
  open,
  settled,
  marks,
  childrenOpen,
  onToggleChildren,
  jumpNumbers
}: {
  row: SidebarChatRow
  projectName: string | null
  open: boolean
  settled: boolean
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
    <div>
      <div
        data-hc={row.key}
        data-sidebar-chat-row=""
        data-current={open ? 'true' : undefined}
        aria-current={open ? 'page' : undefined}
        className={cn('ar', settled && 'settled', isEmphasized(row) && 'em')}
      >
        <button
          type="button"
          className="abtn"
          aria-label={row.title}
          onClick={openChat}
          onKeyDown={(event) => activateOnKey(event, openChat)}
        />
        <div className="abody">
          <span className="aline">
            <AgentMark agent={row.agent} />
            <span className="tx">{row.title}</span>
          </span>
          {row.reply ? (
            <p className={cn('reply', row.state.kind === 'idle' && 'seen')}>{row.reply}</p>
          ) : null}
          <span className="afoot">
            <span>
              <FolderIcon />
            </span>
            <span className="pjn">{projectName}</span>
            {row.branch ? (
              <span className="br">
                <BranchIcon />
                <span>{row.branch}</span>
              </span>
            ) : null}
          </span>
        </div>
        {hasChildren ? (
          <>
            <ChildrenChip
              count={row.children.length}
              open={childrenOpen}
              onToggle={() => onToggleChildren(row.key)}
              style={{ top: 31, left: 8 }}
            />
            {childrenOpen ? (
              <span
                className="stem"
                style={{ top: 49, bottom: -1, left: ACTIVITY_STEM_LEFT, borderLeft: '1px solid' }}
              />
            ) : null}
          </>
        ) : null}
        <JumpBadge number={jumpNumbers.get(row.key)} />
        {row.state.kind === 'idle' ? null : (
          <span className="astatus">
            <SidebarChatStatusGlyph state={row.state} />
          </span>
        )}
        <RowActions row={row} settled={settled} marks={marks} />
      </div>
      {hasChildren && childrenOpen ? (
        <div className="kids">
          {row.children.map((child, index) => {
            const last = index === row.children.length - 1
            const jump = jumpNumbers.get(child.key)
            return (
              <div key={child.key} className="crow" data-hc={child.key}>
                <span
                  className="stem"
                  style={
                    last
                      ? {
                          left: ACTIVITY_STEM_LEFT,
                          top: 0,
                          height: '50%',
                          width: 10,
                          borderLeft: '1px solid',
                          borderBottom: '1px solid',
                          borderBottomLeftRadius: 6
                        }
                      : { left: ACTIVITY_STEM_LEFT, top: -1, bottom: -1, borderLeft: '1px solid' }
                  }
                />
                <div
                  role="button"
                  tabIndex={0}
                  data-sidebar-chat-child=""
                  className="tr"
                  style={{ paddingLeft: 30 }}
                  onClick={openChat}
                  onKeyDown={(event) => activateOnKey(event, openChat)}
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
          })}
        </div>
      ) : null}
    </div>
  )
})
