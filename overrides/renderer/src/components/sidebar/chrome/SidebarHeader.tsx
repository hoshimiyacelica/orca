import React from 'react'
import { useTranslation } from 'react-i18next'
import { useAppStore } from '@/store/index'
import { useTranslate } from '@/i18n/use-translate'
import { PROJECTS_SECTION_GROUP_KEY } from '@shared/sidebar-list/sections/group-keys'
import { useSidebarChatPreference } from '@/components/sidebar-chats/sidebar-chats-view-state'
import { openNewChat } from '@/components/sidebar-chats/open-project-new-chat'
import { SidebarScopeDropdown } from '@/components/sidebar-chats/SidebarScopeDropdown'
import { SidebarViewOptionsMenu } from '@/components/sidebar-chats/SidebarViewOptionsMenu'
import { SidebarHiddenWorkspacesNotice } from '@/components/sidebar-chats/SidebarHiddenWorkspacesNotice'
import { NewChatIcon, SearchIcon } from '@/components/sidebar-chats/sidebar-chat-icons'
import { formatPrimaryShortcutLabel } from '@/lib/keyboard/useShortcutLabel'
import { cn } from '@/lib/class-names'
import {
  BAR_ICON_BUTTON_CLASS,
  FOCUS_RING_CLASS,
  CONTROL_HEIGHT
} from '@/components/ui/flat-surface-classes'
import { Inbox, Plus } from 'lucide-react'
import { openWorkspaceCreationComposerWithTourHandoff } from '@/components/contextual-tours/workspace-creation-tour-handoff'
import '@/i18n/ja-overrides-catalog'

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

type TopRowProps = Readonly<{
  icon: React.ReactNode
  label: string
  shortcut: string
  emphasized: boolean
  onClick: () => void
}>

function TopRow({ icon, label, shortcut, emphasized, onClick }: TopRowProps): React.JSX.Element {
  return (
    <button
      type="button"
      onClick={onClick}
      className={cn(
        CONTROL_HEIGHT.md,
        'flex w-full cursor-default items-center rounded-[6px] text-left text-[13px] text-foreground hover:bg-surface-hover active:bg-surface-pressed',
        emphasized && 'font-medium',
        FOCUS_RING_CLASS
      )}
    >
      <span className="flex h-8 w-[30px] shrink-0 items-center justify-center text-muted-foreground">
        {icon}
      </span>
      <span className="min-w-0 flex-1 truncate">{label}</span>
      <span className="shrink-0 pr-2 text-[11px] text-foreground-tertiary">{shortcut}</span>
    </button>
  )
}

const SidebarHeader = React.memo(function SidebarHeader(): React.JSX.Element {
  const t = useTranslate()
  useTranslation()
  useKeepChatListShown()
  const openModal = useAppStore((s) => s.openModal)
  const [view, setView] = useSidebarChatPreference('view')
  const keybindings = useAppStore((s) => s.keybindings)
  const newChatShortcut = formatPrimaryShortcutLabel('workspace.create', keybindings)
  const searchShortcut = formatPrimaryShortcutLabel('worktree.palette', keybindings)
  const activity = view === 'activity'
  const toggleLabel = activity
    ? t('overrides.sidebarChats.switchToOrganized', 'Switch to organized view')
    : t('overrides.sidebarChats.switchToActivity', 'Switch to activity view')
  const newWorkspaceLabel = t('auto.components.sidebar.SidebarHeader.92154beb7e', 'New workspace')
  const openSearch = (): void => openModal('worktree-palette')
  return (
    <div
      data-sidebar-chat-header={view}
      data-contextual-tour-target="sidebar-navigation"
      className="flex shrink-0 flex-col px-2 pt-2"
    >
      <TopRow
        icon={<NewChatIcon className="size-4" />}
        label={t('overrides.sidebarChats.newChat', 'New chat')}
        shortcut={newChatShortcut}
        emphasized
        onClick={() => void openNewChat()}
      />
      <TopRow
        icon={<SearchIcon className="size-4" />}
        label={t('overrides.sidebarChats.search', 'Search')}
        shortcut={searchShortcut}
        emphasized={false}
        onClick={openSearch}
      />
      <div className="flex items-center gap-1 pt-2 pb-1.5">
        <div className="flex min-w-0 flex-1">
          <SidebarScopeDropdown />
        </div>
        <button
          type="button"
          title={newWorkspaceLabel}
          aria-label={newWorkspaceLabel}
          data-contextual-tour-target="workspace-create-control"
          className={BAR_ICON_BUTTON_CLASS}
          onClick={openWorkspaceCreationComposerWithTourHandoff}
        >
          <Plus className="size-4" />
        </button>
        <button
          type="button"
          title={toggleLabel}
          aria-label={toggleLabel}
          aria-pressed={activity}
          data-sidebar-chat-view-toggle=""
          className={cn(
            BAR_ICON_BUTTON_CLASS,
            'aria-pressed:bg-surface-selected aria-pressed:text-foreground'
          )}
          onClick={() => setView(activity ? 'organized' : 'activity')}
        >
          <Inbox className="size-4" />
        </button>
        <SidebarViewOptionsMenu activity={activity} />
      </div>
      <SidebarHiddenWorkspacesNotice />
    </div>
  )
})

export default SidebarHeader
