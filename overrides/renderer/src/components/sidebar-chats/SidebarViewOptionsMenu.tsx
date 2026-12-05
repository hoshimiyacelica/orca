import React from 'react'
import { Ellipsis } from 'lucide-react'
import { useAppStore } from '@/store'
import { useBots, useBotsEnabled } from '@/lib/bot-catalog'
import { useTranslate } from '@/i18n/use-translate'
import { cn } from '@/lib/class-names'
import { BAR_ICON_BUTTON_CLASS } from '@/components/ui/flat-surface-classes'
import {
  DropdownMenu,
  DropdownMenuCheckboxItem,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuSeparator,
  DropdownMenuSub,
  DropdownMenuSubContent,
  DropdownMenuSubTrigger,
  DropdownMenuTrigger
} from '@/components/ui/dropdown-menu'
import { Switch } from '@/components/ui/switch'
import { useSidebarHostScopeOptions } from '@/components/sidebar/worktree-list/controls/use-sidebar-host-scope-options'
import {
  ACTIVITY_PERIODS,
  SIDEBAR_SECTIONS,
  type ActivityPeriod
} from '@/components/sidebar-chats/sidebar-chat-projections'
import { sidebarChatSortOf } from '@/components/sidebar-chats/sidebar-chat-groups'
import { useSidebarChatPreference } from '@/components/sidebar-chats/sidebar-chats-view-state'
import {
  ORGANIZE_CHOICES,
  PROJECT_ORDER_CHOICES,
  ROW_FIELD_CHOICES,
  SORT_CHOICES
} from '@/components/sidebar-chats/sidebar-view-option-choices'
import { SIDEBAR_HIDE_FILTERS } from '@/components/sidebar-chats/sidebar-hide-filters'
import type { SidebarHideFilter } from '@/components/sidebar-chats/sidebar-hide-filters'
import '@/i18n/ja-overrides-catalog'

const MENU_WIDTH_CLASS = 'w-[232px]'
const KEEP_OPEN = (event: Event): void => event.preventDefault()

function GroupLabel({ children }: Readonly<{ children: string }>): React.JSX.Element {
  return (
    <DropdownMenuLabel className="px-2 text-[11px] leading-[14px] font-medium text-foreground-tertiary">
      {children}
    </DropdownMenuLabel>
  )
}

function HideFilterItem({
  filter
}: Readonly<{ filter: SidebarHideFilter }>): React.JSX.Element | null {
  const t = useTranslate()
  const checked = useAppStore((state) => filter.isActive(state))
  const hasBots = useBots(useBotsEnabled()).length > 0
  if (filter.id === 'bot' && !hasBots && checked) {
    return null
  }
  return (
    <DropdownMenuCheckboxItem
      checked={checked}
      onCheckedChange={filter.apply}
      onSelect={KEEP_OPEN}
      data-sidebar-hide-filter={filter.id}
    >
      {t(filter.labelKey, filter.label)}
    </DropdownMenuCheckboxItem>
  )
}

function HideWorkspacesSubmenu(): React.JSX.Element {
  const t = useTranslate()
  const hidingSleeping = useAppStore((state) => !state.showSleepingWorkspaces)
  const keepDefaultBranch = useAppStore((state) => state.alwaysShowDefaultBranchWorkspace)
  const setKeepDefaultBranch = useAppStore((state) => state.setAlwaysShowDefaultBranchWorkspace)
  return (
    <DropdownMenuSub>
      <DropdownMenuSubTrigger>
        {t('overrides.sidebarChats.hideWorkspaces', 'Hide workspaces')}
      </DropdownMenuSubTrigger>
      <DropdownMenuSubContent className="w-56">
        {SIDEBAR_HIDE_FILTERS.map((filter) => (
          <React.Fragment key={filter.id}>
            <HideFilterItem filter={filter} />
            {filter.id === 'sleeping' && hidingSleeping ? (
              <DropdownMenuCheckboxItem
                checked={keepDefaultBranch}
                onCheckedChange={setKeepDefaultBranch}
                onSelect={KEEP_OPEN}
                className="pl-8"
              >
                {t('overrides.sidebarChats.keepDefaultBranch', 'Except default branch')}
              </DropdownMenuCheckboxItem>
            ) : null}
          </React.Fragment>
        ))}
      </DropdownMenuSubContent>
    </DropdownMenuSub>
  )
}

function OrganizeGroup({ activity }: Readonly<{ activity: boolean }>): React.JSX.Element {
  const t = useTranslate()
  const groupBy = useAppStore((state) => state.groupBy)
  const setGroupBy = useAppStore((state) => state.setGroupBy)
  const [split, setSplit] = useSidebarChatPreference('splitByWorktree')
  return (
    <>
      <GroupLabel>{t('overrides.sidebarChats.organizeGroup', 'Organize')}</GroupLabel>
      <DropdownMenuRadioGroup
        value={groupBy}
        onValueChange={(value) => {
          const choice = ORGANIZE_CHOICES.find((candidate) => candidate.id === value)
          if (choice) {
            setGroupBy(choice.id)
          }
        }}
      >
        {ORGANIZE_CHOICES.map((choice) => (
          <React.Fragment key={choice.id}>
            <DropdownMenuRadioItem value={choice.id} disabled={activity} onSelect={KEEP_OPEN}>
              {t(choice.labelKey, choice.label)}
            </DropdownMenuRadioItem>
            {choice.id === 'repo' ? (
              <DropdownMenuCheckboxItem
                checked={split}
                onCheckedChange={setSplit}
                disabled={activity || groupBy !== 'repo'}
                onSelect={KEEP_OPEN}
                className="pl-8"
              >
                {t('overrides.sidebarChats.splitByWorktree', 'Split by worktree')}
              </DropdownMenuCheckboxItem>
            ) : null}
          </React.Fragment>
        ))}
      </DropdownMenuRadioGroup>
    </>
  )
}

function PeriodsGroup({ activity }: Readonly<{ activity: boolean }>): React.JSX.Element {
  const t = useTranslate()
  const [periods, setPeriods] = useSidebarChatPreference('periods')
  const toggle = (id: ActivityPeriod, shown: boolean): void =>
    setPeriods(shown ? [...periods, id] : periods.filter((period) => period !== id))
  return (
    <>
      <GroupLabel>{t('overrides.sidebarChats.periodsGroup', 'Periods')}</GroupLabel>
      {ACTIVITY_PERIODS.map(({ id }) => (
        <DropdownMenuCheckboxItem
          key={id}
          checked={periods.includes(id)}
          onCheckedChange={(shown) => toggle(id, shown)}
          disabled={!activity}
          onSelect={KEEP_OPEN}
        >
          {t(SIDEBAR_SECTIONS[id].labelKey, SIDEBAR_SECTIONS[id].label)}
        </DropdownMenuCheckboxItem>
      ))}
    </>
  )
}

function SortGroup({ activity }: Readonly<{ activity: boolean }>): React.JSX.Element {
  const t = useTranslate()
  const sortBy = useAppStore((state) => state.sortBy)
  const setSortBy = useAppStore((state) => state.setSortBy)
  const groupBy = useAppStore((state) => state.groupBy)
  const projectOrder = useAppStore((state) => state.projectOrderBy)
  const setProjectOrder = useAppStore((state) => state.setProjectOrderBy)
  const showProjectOrder = !activity && groupBy === 'repo'
  return (
    <>
      <GroupLabel>{t('overrides.sidebarChats.sortGroup', 'Sort')}</GroupLabel>
      <DropdownMenuRadioGroup
        value={sidebarChatSortOf(sortBy)}
        onValueChange={(value) => {
          const choice = SORT_CHOICES.find((candidate) => candidate.id === value)
          if (choice) {
            setSortBy(choice.id)
          }
        }}
      >
        {SORT_CHOICES.map((choice) => (
          <DropdownMenuRadioItem key={choice.id} value={choice.id} disabled={activity}>
            {t(choice.labelKey, choice.label)}
          </DropdownMenuRadioItem>
        ))}
      </DropdownMenuRadioGroup>
      {showProjectOrder ? (
        <>
          <GroupLabel>{t('overrides.sidebarChats.projectOrderGroup', 'Project order')}</GroupLabel>
          <DropdownMenuRadioGroup
            value={projectOrder}
            onValueChange={(value) => {
              const choice = PROJECT_ORDER_CHOICES.find((candidate) => candidate.id === value)
              if (choice) {
                setProjectOrder(choice.id)
              }
            }}
          >
            {PROJECT_ORDER_CHOICES.map((choice) => (
              <DropdownMenuRadioItem key={choice.id} value={choice.id}>
                {t(choice.labelKey, choice.label)}
              </DropdownMenuRadioItem>
            ))}
          </DropdownMenuRadioGroup>
        </>
      ) : null}
    </>
  )
}

function FieldsGroup(): React.JSX.Element {
  const t = useTranslate()
  const [fields, setFields] = useSidebarChatPreference('rowFields')
  const { hostOptions } = useSidebarHostScopeOptions()
  const hasRemoteHost = hostOptions.some((host) => host.kind !== 'local')
  return (
    <>
      <GroupLabel>{t('overrides.sidebarChats.fieldsGroup', 'Show')}</GroupLabel>
      {ROW_FIELD_CHOICES.map((choice) => (
        <DropdownMenuCheckboxItem
          key={choice.id}
          checked={fields[choice.id]}
          onCheckedChange={(shown) => setFields({ ...fields, [choice.id]: shown })}
          onSelect={KEEP_OPEN}
        >
          {choice.id === 'location' && hasRemoteHost
            ? t('overrides.sidebarChats.fieldLocationWithHost', 'Location (project and host)')
            : t(choice.labelKey, choice.label)}
        </DropdownMenuCheckboxItem>
      ))}
    </>
  )
}

function CompactItem(): React.JSX.Element {
  const t = useTranslate()
  const compact = useAppStore((state) => state.settings?.compactWorktreeCards === true)
  const setMode = useAppStore((state) => state.setWorktreeCardMode)
  const label = t('overrides.sidebarChats.compact', 'Compact')
  return (
    <DropdownMenuItem onSelect={KEEP_OPEN} onClick={() => setMode(compact ? 'Default' : 'Compact')}>
      <span className="flex-1">{label}</span>
      <Switch
        size="compact"
        checked={compact}
        aria-label={label}
        tabIndex={-1}
        className="pointer-events-none"
      />
    </DropdownMenuItem>
  )
}

export const SidebarViewOptionsMenu = React.memo(function SidebarViewOptionsMenu({
  activity
}: Readonly<{ activity: boolean }>): React.JSX.Element {
  const t = useTranslate()
  const label = t('overrides.sidebarChats.viewOptions', 'View options')
  return (
    <DropdownMenu modal={false}>
      <DropdownMenuTrigger asChild>
        <button
          type="button"
          title={label}
          aria-label={label}
          data-sidebar-view-options=""
          className={cn(BAR_ICON_BUTTON_CLASS, 'aria-expanded:bg-(--bar-icon-hover)')}
        >
          <Ellipsis className="size-4" />
        </button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" sideOffset={4} className={MENU_WIDTH_CLASS}>
        <OrganizeGroup activity={activity} />
        <DropdownMenuSeparator />
        <PeriodsGroup activity={activity} />
        <DropdownMenuSeparator />
        <SortGroup activity={activity} />
        <DropdownMenuSeparator />
        <FieldsGroup />
        <DropdownMenuSeparator />
        <HideWorkspacesSubmenu />
        <CompactItem />
      </DropdownMenuContent>
    </DropdownMenu>
  )
})
