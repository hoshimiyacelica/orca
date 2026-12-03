import React from 'react'
import { useTranslation } from 'react-i18next'
import { Bell } from 'lucide-react'
import { useAppStore } from '@/store/index'
import { useTranslate } from '@/i18n/use-translate'
import { Button } from '@/components/ui/button'
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip'
import { cn } from '@/lib/class-names'
import { PROJECTS_SECTION_GROUP_KEY } from '@shared/sidebar-list/sections/group-keys'
import { ProjectsCollapseAllButton } from '@/components/sidebar/worktree-list/controls/ProjectsCollapseAllButton'
import { useProjectsCollapseShortcut } from '@/components/sidebar/worktree-list/controls/use-projects-collapse-shortcut'
import { sidebarProjectId } from '@/components/sidebar-chats/sidebar-chat-rows'
import {
  useSidebarChatView,
  useSidebarProjectCollapse
} from '@/components/sidebar-chats/sidebar-chats-view-state'
import { useSidebarProjects } from '@/components/sidebar-chats/use-sidebar-chat-rows'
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

function ProjectsCollapseAll(): React.JSX.Element | null {
  const projects = useSidebarProjects()
  const { collapsed, setAll } = useSidebarProjectCollapse()
  const ids = React.useMemo(
    () => projects.map((project) => sidebarProjectId(project.key)),
    [projects]
  )
  const allCollapsed = ids.length > 0 && ids.every((id) => collapsed.has(id))
  const toggleAll = React.useCallback(() => setAll(ids, !allCollapsed), [ids, allCollapsed, setAll])
  useProjectsCollapseShortcut(ids.length > 0, toggleAll)
  return ids.length > 0 ? (
    <ProjectsCollapseAllButton allCollapsed={allCollapsed} onToggle={toggleAll} />
  ) : null
}

const SidebarHeader = React.memo(function SidebarHeader(): React.JSX.Element {
  const t = useTranslate()
  useTranslation()
  useKeepChatListShown()
  const [view, setView] = useSidebarChatView()
  const inbox = view === 'inbox'
  const title = inbox
    ? t('overrides.sidebarChats.inboxTitle', 'Inbox')
    : t('overrides.sidebarChats.projectsTitle', 'Projects')
  const toggleLabel = inbox
    ? t('overrides.sidebarChats.switchToProjects', 'Switch to projects view')
    : t('overrides.sidebarChats.switchToInbox', 'Switch to inbox')
  return (
    <div
      data-sidebar-chat-header={view}
      className="group/sidebar-header mt-1 flex h-7 min-w-0 shrink-0 items-center justify-between gap-1 px-2"
    >
      <span className="min-w-0 truncate pl-2 text-xs font-semibold text-muted-foreground select-none">
        {title}
      </span>
      <div className="flex shrink-0 items-center gap-0.5">
        {inbox ? null : <ProjectsCollapseAll />}
        <Tooltip>
          <TooltipTrigger asChild>
            <Button
              type="button"
              variant="ghost-muted"
              size="icon-xs"
              aria-label={toggleLabel}
              aria-pressed={inbox}
              data-sidebar-chat-view-toggle=""
              className={cn(inbox && 'bg-accent text-foreground hover:bg-accent')}
              onClick={() => setView(inbox ? 'projects' : 'inbox')}
            >
              <Bell className="size-3.5" />
            </Button>
          </TooltipTrigger>
          <TooltipContent side="bottom" sideOffset={6}>
            {toggleLabel}
          </TooltipContent>
        </Tooltip>
      </div>
    </div>
  )
})

export default SidebarHeader
