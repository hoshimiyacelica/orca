import React from 'react'
import { useTranslation } from 'react-i18next'
import { useAppStore } from '@/store/index'
import { useTranslate } from '@/i18n/use-translate'
import { PROJECTS_SECTION_GROUP_KEY } from '@shared/sidebar-list/sections/group-keys'
import { useProjectsCollapseShortcut } from '@/components/sidebar/worktree-list/controls/use-projects-collapse-shortcut'
import { sidebarProjectId } from '@/components/sidebar-chats/sidebar-chat-rows'
import { isRowCompleted } from '@/components/sidebar-chats/sidebar-chat-projections'
import {
  useSidebarChatPreference,
  useSidebarGroupCollapse
} from '@/components/sidebar-chats/sidebar-chats-view-state'
import {
  useSidebarChatRows,
  useSidebarProjects
} from '@/components/sidebar-chats/use-sidebar-chat-rows'
import { useSidebarChatMarks } from '@/components/sidebar-chats/sidebar-chat-marks'
import { openNewChat } from '@/components/sidebar-chats/open-project-new-chat'
import {
  BellIcon,
  NewChatIcon,
  PlusIcon,
  SearchIcon
} from '@/components/sidebar-chats/sidebar-chat-icons'
import { openWorkspaceCreationComposerWithTourHandoff } from '@/components/contextual-tours/workspace-creation-tour-handoff'
import '@/i18n/ja-overrides-catalog'

const NEW_CHAT_SHORTCUT_LABEL = 'Ctrl+N'

function useKeepChatListShown(): void {
  const sidebarBody = useAppStore((s) => s.sidebarBody ?? 'workspaces')
  const setSidebarBody = useAppStore((s) => s.setSidebarBody)
  const projectsSectionFolded = useAppStore((s) =>
    s.collapsedGroups.has(PROJECTS_SECTION_GROUP_KEY)
  )
  const toggleCollapsedGroup = useAppStore((s) => s.toggleCollapsedGroup)
  React.useEffect(() => {
    if (sidebarBody === 'agents') {
      setSidebarBody('workspaces')
    }
  }, [sidebarBody, setSidebarBody])
  React.useEffect(() => {
    if (projectsSectionFolded) {
      toggleCollapsedGroup(PROJECTS_SECTION_GROUP_KEY)
    }
  }, [projectsSectionFolded, toggleCollapsedGroup])
}

function useCollapseAllShortcut(): void {
  const projects = useSidebarProjects()
  const { collapsed, setAll } = useSidebarGroupCollapse()
  const ids = React.useMemo(
    () => projects.map((project) => sidebarProjectId(project.key)),
    [projects]
  )
  const allCollapsed = ids.length > 0 && ids.every((id) => collapsed.has(id))
  const toggleAll = React.useCallback(() => setAll(ids, !allCollapsed), [ids, allCollapsed, setAll])
  useProjectsCollapseShortcut(ids.length > 0, toggleAll)
}

function useNeedsAttention(): boolean {
  const { rows } = useSidebarChatRows()
  const { done } = useSidebarChatMarks()
  return React.useMemo(
    () =>
      rows.some(
        (row) =>
          !isRowCompleted(row, done) &&
          (row.state.kind === 'attention' ||
            row.state.kind === 'failed' ||
            row.state.kind === 'unread')
      ),
    [rows, done]
  )
}

const SidebarHeader = React.memo(function SidebarHeader(): React.JSX.Element {
  const t = useTranslate()
  useTranslation()
  useKeepChatListShown()
  useCollapseAllShortcut()
  const openModal = useAppStore((s) => s.openModal)
  const [view, setView] = useSidebarChatPreference('view')
  const attention = useNeedsAttention()
  const inbox = view === 'activity'
  const title = inbox
    ? t('overrides.sidebarChats.inboxTitle', 'Activity')
    : t('overrides.sidebarChats.projectsTitle', 'By project')
  const toggleLabel = inbox
    ? t('overrides.sidebarChats.switchToProjects', 'Switch to projects view')
    : t('overrides.sidebarChats.switchToInbox', 'Switch to activity view')
  const searchLabel = t('overrides.sidebarChats.search', 'Search')
  const newChatLabel = t('overrides.sidebarChats.newChat', 'New chat')
  const newWorkspaceLabel = t('auto.components.sidebar.SidebarHeader.92154beb7e', 'New workspace')
  const openSearch = (): void => openModal('worktree-palette')
  return (
    <div
      data-sidebar-chat-header={view}
      data-contextual-tour-target="sidebar-navigation"
      className="ob shrink-0"
    >
      <div className="hd">
        <span className="ttl">{title}</span>
        <button
          type="button"
          className="ib"
          title={searchLabel}
          aria-label={searchLabel}
          onClick={openSearch}
        >
          <SearchIcon />
        </button>
        <button
          type="button"
          className="ib new-ws"
          title={newWorkspaceLabel}
          aria-label={newWorkspaceLabel}
          data-contextual-tour-target="workspace-create-control"
          onClick={openWorkspaceCreationComposerWithTourHandoff}
        >
          <PlusIcon />
        </button>
        <button
          type="button"
          className="ib bell"
          title={toggleLabel}
          aria-label={toggleLabel}
          aria-pressed={inbox}
          data-sidebar-chat-view-toggle=""
          onClick={() => setView(inbox ? 'organized' : 'activity')}
        >
          <BellIcon />
          {attention ? <span className="dot" /> : null}
        </button>
      </div>
      <div className="nav">
        <button type="button" className="nrow" onClick={() => void openNewChat()}>
          <span className="lead-ic">
            <NewChatIcon />
          </span>
          <span>{newChatLabel}</span>
          <span className="k">{NEW_CHAT_SHORTCUT_LABEL}</span>
        </button>
        <button type="button" className="nrow srch" onClick={openSearch}>
          <span className="lead-ic">
            <SearchIcon />
          </span>
          <span>{searchLabel}</span>
        </button>
      </div>
    </div>
  )
})

export default SidebarHeader
