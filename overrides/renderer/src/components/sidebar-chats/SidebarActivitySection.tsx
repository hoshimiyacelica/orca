import React from 'react'
import { cn } from '@/lib/class-names'
import { useTranslate } from '@/i18n/use-translate'
import type { SidebarChatRow } from '@/components/sidebar-chats/sidebar-chat-rows'
import type { SidebarActivitySections } from '@/components/sidebar-chats/sidebar-chat-projections'
import { SidebarActivityRow } from '@/components/sidebar-chats/SidebarActivityRow'
import type { SidebarRowContext } from '@/components/sidebar-chats/SidebarProjectsSection'
import { ChevronIcon } from '@/components/sidebar-chats/sidebar-chat-icons'
import '@/i18n/ja-overrides-catalog'

type ProjectNameOf = (row: SidebarChatRow) => string | null

function ActivityRows({
  rows,
  settled,
  context,
  projectNameOf
}: {
  rows: readonly SidebarChatRow[]
  settled: boolean
  context: SidebarRowContext
  projectNameOf: ProjectNameOf
}): React.JSX.Element {
  return (
    <>
      {rows.map((row) => (
        <SidebarActivityRow
          key={row.key}
          row={row}
          projectName={projectNameOf(row)}
          open={row.key === context.openRowKey}
          settled={settled}
          marks={context.marks}
          childrenOpen={!context.closedChildren.has(row.key)}
          onToggleChildren={context.onToggleChildren}
          jumpNumbers={context.jumpNumbers}
        />
      ))}
    </>
  )
}

function ActivitySection({
  label,
  rows,
  context,
  projectNameOf
}: {
  label: string
  rows: readonly SidebarChatRow[]
  context: SidebarRowContext
  projectNameOf: ProjectNameOf
}): React.JSX.Element | null {
  if (rows.length === 0) {
    return null
  }
  return (
    <div className="asec">
      <div className="slab">
        <span className="cs" />
        <span>{label}</span>
      </div>
      <div className="rows">
        <ActivityRows rows={rows} settled={false} context={context} projectNameOf={projectNameOf} />
      </div>
    </div>
  )
}

export function SidebarActivitySection({
  sections,
  earlierOpen,
  onToggleEarlier,
  context,
  projectNameOf
}: {
  sections: SidebarActivitySections
  earlierOpen: boolean
  onToggleEarlier: () => void
  context: SidebarRowContext
  projectNameOf: ProjectNameOf
}): React.JSX.Element {
  const t = useTranslate()
  const empty =
    sections.attention.length +
      sections.today.length +
      sections.yesterday.length +
      sections.earlier.length ===
    0
  if (empty) {
    return <p className="empty">{t('overrides.sidebarChats.inboxEmpty', 'No chats yet')}</p>
  }
  return (
    <>
      <ActivitySection
        label={t('overrides.sidebarChats.sectionAttention', 'Needs attention')}
        rows={sections.attention}
        context={context}
        projectNameOf={projectNameOf}
      />
      <ActivitySection
        label={t('overrides.sidebarChats.sectionToday', 'Today')}
        rows={sections.today}
        context={context}
        projectNameOf={projectNameOf}
      />
      <ActivitySection
        label={t('overrides.sidebarChats.sectionYesterday', 'Yesterday')}
        rows={sections.yesterday}
        context={context}
        projectNameOf={projectNameOf}
      />
      {sections.earlier.length > 0 ? (
        <div className={cn('asec earlier', earlierOpen && 'open')}>
          <button
            type="button"
            className={cn('slab fold', earlierOpen && 'open')}
            aria-expanded={earlierOpen}
            onClick={onToggleEarlier}
          >
            <ChevronIcon />
            <span>{t('overrides.sidebarChats.sectionEarlier', 'Earlier')}</span>
          </button>
          <div className="rows">
            <ActivityRows
              rows={sections.earlier}
              settled={false}
              context={context}
              projectNameOf={projectNameOf}
            />
          </div>
        </div>
      ) : null}
    </>
  )
}

export function SidebarDoneBar({
  rows,
  open,
  onToggle,
  context,
  projectNameOf
}: {
  rows: readonly SidebarChatRow[]
  open: boolean
  onToggle: () => void
  context: SidebarRowContext
  projectNameOf: ProjectNameOf
}): React.JSX.Element {
  const t = useTranslate()
  return (
    <div className={cn('dwrap', open && 'open')} data-sidebar-done-bar="">
      <div className="dlist">
        <ActivityRows rows={rows} settled context={context} projectNameOf={projectNameOf} />
      </div>
      <button type="button" className="dbar" aria-expanded={open} onClick={onToggle}>
        <ChevronIcon />
        <span>{t('overrides.sidebarChats.doneBar', 'Done')}</span>
        <span className="n">{rows.length}</span>
      </button>
    </div>
  )
}
