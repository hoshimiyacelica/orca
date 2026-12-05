import type { PRState } from '@shared/github/pull-requests/pull-request-types'

export type SidebarPullRequestGroup = PRState | 'none'

export const PR_STATE_ORDER = [
  'open',
  'draft',
  'merged',
  'closed',
  'none'
] as const satisfies readonly SidebarPullRequestGroup[]

export const PR_STATE_PRESENTATION: Readonly<
  Record<SidebarPullRequestGroup, Readonly<{ labelKey: string; label: string; colorClass: string }>>
> = {
  open: {
    labelKey: 'overrides.sidebarChats.prOpen',
    label: 'Open',
    colorClass: 'text-(--pr-open)'
  },
  draft: {
    labelKey: 'overrides.sidebarChats.prDraft',
    label: 'Draft',
    colorClass: 'text-(--pr-draft)'
  },
  merged: {
    labelKey: 'overrides.sidebarChats.prMerged',
    label: 'Merged',
    colorClass: 'text-(--pr-merged)'
  },
  closed: {
    labelKey: 'overrides.sidebarChats.prClosed',
    label: 'Closed',
    colorClass: 'text-(--pr-closed)'
  },
  none: {
    labelKey: 'overrides.sidebarChats.prNone',
    label: 'No PR',
    colorClass: 'text-foreground-tertiary'
  }
}
