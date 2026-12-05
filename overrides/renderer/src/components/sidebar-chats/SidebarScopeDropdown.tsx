import React from 'react'
import { Check, ChevronDown, FolderPlus } from 'lucide-react'
import { useAppStore } from '@/store'
import { useTranslate } from '@/i18n/use-translate'
import { cn } from '@/lib/class-names'
import {
  CONTROL_HEIGHT,
  FOCUS_RING_CLASS,
  ROW_HIGHLIGHT_CLASS
} from '@/components/ui/flat-surface-classes'
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover'
import { FadingText } from '@/components/fading-text/FadingText'
import { searchRepos } from '@/lib/workspace/catalog/repo-search'
import { useSidebarHostScopeOptions } from '@/components/sidebar/worktree-list/controls/use-sidebar-host-scope-options'
import { translateHostDisplayLabel } from '@/runtime/hosts/display/execution-host-label'
import { withoutHiddenRepos } from '@shared/project/catalog/hidden-projects'
import { pickerExecutionHosts } from '@shared/execution-host/managed-orcad-execution-host'
import {
  getCheckedHostRows,
  toggleAllVisibleHosts,
  toggleVisibleHostRow
} from '@shared/workspace-view/workspace-host-visibility'
import { ALL_EXECUTION_HOSTS_SCOPE } from '@shared/execution-host/execution-host'
import type { Repo } from '@shared/repository/repo-types'
import { ProjectGlyph } from '@/components/sidebar-chats/ProjectGlyph'
import '@/i18n/ja-overrides-catalog'

const ITEM_CLASS = cn(
  CONTROL_HEIGHT.sm,
  'flex w-full cursor-default items-center gap-2 rounded-[6px] px-2 text-left text-[13px]',
  ROW_HIGHLIGHT_CLASS
)

function ScopeProjectGlyph({ repo }: Readonly<{ repo: Repo }>): React.JSX.Element {
  return repo.repoIcon ? (
    <ProjectGlyph repo={repo} className="size-4" />
  ) : (
    <span className="flex size-4 items-center justify-center rounded-[4px] bg-surface-filled text-[9px] leading-none font-semibold text-muted-foreground uppercase">
      {Array.from(repo.displayName)[0] ?? ''}
    </span>
  )
}

function useScopedRepos(): readonly Repo[] {
  const repos = useAppStore((state) => state.repos)
  const filterRepoIds = useAppStore((state) => state.filterRepoIds)
  return React.useMemo(() => {
    const listed = withoutHiddenRepos(repos)
    return filterRepoIds.flatMap((id) => listed.filter((repo) => repo.id === id).slice(0, 1))
  }, [repos, filterRepoIds])
}

function ScopeTrigger(props: React.ComponentProps<'button'>): React.JSX.Element {
  const t = useTranslate()
  const scoped = useScopedRepos()
  const first = scoped[0]
  return (
    <button
      {...props}
      type="button"
      data-sidebar-scope=""
      className={cn(
        CONTROL_HEIGHT.sm,
        'flex min-w-0 items-center gap-1 rounded-[6px] bg-surface-filled px-2 text-[12px] font-medium text-muted-foreground hover:bg-(--surface-filled-hover) aria-expanded:bg-(--surface-filled-hover) active:bg-(--surface-filled-pressed)',
        FOCUS_RING_CLASS
      )}
    >
      {first ? <ScopeProjectGlyph repo={first} /> : null}
      <FadingText className="text-foreground">
        {first ? first.displayName : t('overrides.sidebarChats.allProjects', 'All projects')}
      </FadingText>
      {scoped.length > 1 ? (
        <span className="shrink-0 text-foreground-tertiary">
          {t('overrides.sidebarChats.moreProjects', '+{{n}} more', { n: scoped.length - 1 })}
        </span>
      ) : null}
      <ChevronDown className="size-3 shrink-0" />
    </button>
  )
}

function CheckMark({ checked }: Readonly<{ checked: boolean }>): React.JSX.Element {
  return (
    <Check
      aria-hidden
      className={cn('ml-auto size-3.5 shrink-0 text-foreground', checked ? '' : 'invisible')}
    />
  )
}

function ProjectItems({ query }: Readonly<{ query: string }>): React.JSX.Element {
  const t = useTranslate()
  const repos = useAppStore((state) => state.repos)
  const filterRepoIds = useAppStore((state) => state.filterRepoIds)
  const setFilterRepoIds = useAppStore((state) => state.setFilterRepoIds)
  const listed = React.useMemo(
    () =>
      withoutHiddenRepos(repos).filter(
        (repo, index, all) => all.findIndex((other) => other.id === repo.id) === index
      ),
    [repos]
  )
  const matching = React.useMemo(() => searchRepos(listed, query), [listed, query])
  const toggle = (repoId: string): void =>
    setFilterRepoIds(
      filterRepoIds.includes(repoId)
        ? filterRepoIds.filter((id) => id !== repoId)
        : [...filterRepoIds, repoId]
    )
  return (
    <>
      {query === '' ? (
        <button
          type="button"
          role="menuitemcheckbox"
          aria-checked={filterRepoIds.length === 0}
          className={ITEM_CLASS}
          onClick={() => setFilterRepoIds([])}
        >
          {t('overrides.sidebarChats.allProjects', 'All projects')}
          <CheckMark checked={filterRepoIds.length === 0} />
        </button>
      ) : null}
      {matching.map((repo) => (
        <button
          key={repo.id}
          type="button"
          role="menuitemcheckbox"
          aria-checked={filterRepoIds.includes(repo.id)}
          className={ITEM_CLASS}
          onClick={() => toggle(repo.id)}
        >
          <ScopeProjectGlyph repo={repo} />
          <FadingText className="flex-1">{repo.displayName}</FadingText>
          <CheckMark checked={filterRepoIds.includes(repo.id)} />
        </button>
      ))}
    </>
  )
}

function HostItems(): React.JSX.Element | null {
  const t = useTranslate()
  const { hostOptions } = useSidebarHostScopeOptions()
  const visibleHostIds = useAppStore((state) => state.visibleWorkspaceHostIds)
  const setVisibleHostIds = useAppStore((state) => state.setVisibleWorkspaceHostIds)
  const setHostScope = useAppStore((state) => state.setWorkspaceHostScope)
  const rows = pickerExecutionHosts(hostOptions)
  if (rows.length < 2) {
    return null
  }
  const checkedIds = new Set(
    (visibleHostIds ? getCheckedHostRows(rows, visibleHostIds) : rows).map((host) => host.id)
  )
  const toggle = (host: (typeof rows)[number]): void => {
    const next = toggleVisibleHostRow(hostOptions, visibleHostIds, host)
    if (next !== undefined) {
      setVisibleHostIds(next)
    }
  }
  const showAll = (): void => {
    const next = toggleAllVisibleHosts(hostOptions, visibleHostIds)
    if (next === null) {
      setHostScope(ALL_EXECUTION_HOSTS_SCOPE)
    } else if (next) {
      setVisibleHostIds(next)
    }
  }
  return (
    <>
      <div className="my-1 h-px bg-(--menu-separator-default)" />
      <div className="px-2 py-1 text-[11px] leading-[14px] font-medium text-foreground-tertiary">
        {t('overrides.sidebarChats.hostsHeading', 'Hosts')}
      </div>
      <button
        type="button"
        role="menuitemcheckbox"
        aria-checked={visibleHostIds === null}
        className={ITEM_CLASS}
        onClick={showAll}
      >
        {t('overrides.sidebarChats.allHosts', 'All hosts')}
        <CheckMark checked={visibleHostIds === null} />
      </button>
      {rows.map((host) => (
        <button
          key={host.id}
          type="button"
          role="menuitemcheckbox"
          aria-checked={visibleHostIds !== null && checkedIds.has(host.id)}
          className={ITEM_CLASS}
          onClick={() => toggle(host)}
        >
          <FadingText className="flex-1">{translateHostDisplayLabel(host, t)}</FadingText>
          <CheckMark checked={visibleHostIds !== null && checkedIds.has(host.id)} />
        </button>
      ))}
    </>
  )
}

export const SidebarScopeDropdown = React.memo(function SidebarScopeDropdown(): React.JSX.Element {
  const t = useTranslate()
  const [open, setOpen] = React.useState(false)
  const [query, setQuery] = React.useState('')
  const openModal = useAppStore((state) => state.openModal)
  const changeOpen = (next: boolean): void => {
    setOpen(next)
    setQuery('')
  }
  return (
    <Popover open={open} onOpenChange={changeOpen}>
      <PopoverTrigger asChild>
        <ScopeTrigger />
      </PopoverTrigger>
      <PopoverContent
        tone="menu"
        align="start"
        sideOffset={4}
        className="w-[232px] p-1"
        onKeyDown={(event) => event.stopPropagation()}
      >
        <input
          autoFocus
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          placeholder={t('overrides.sidebarChats.searchProjects', 'Search projects')}
          className="mb-1 h-8 w-full rounded-[6px] bg-transparent px-2 text-[13px] text-foreground outline-none placeholder:text-foreground-tertiary"
        />
        <div className="mb-1 h-px bg-(--menu-separator-default)" />
        <div className="max-h-72 overflow-y-auto">
          <ProjectItems query={query} />
          {query === '' ? <HostItems /> : null}
        </div>
        <div className="my-1 h-px bg-(--menu-separator-default)" />
        <button
          type="button"
          className={ITEM_CLASS}
          onClick={() => {
            changeOpen(false)
            openModal('add-repo')
          }}
        >
          <FolderPlus className="size-4 text-muted-foreground" />
          {t('overrides.sidebarChats.newProject', 'New project')}
        </button>
      </PopoverContent>
    </Popover>
  )
})
