import React from 'react'
import { usePersistedState } from '@/lib/local-preference'
import {
  ACTIVITY_PERIODS,
  sectionRecord,
  SIDEBAR_SECTIONS,
  type ActivityPeriod,
  type SidebarSectionId
} from '@/components/sidebar-chats/sidebar-chat-projections'
import type { SidebarRowFields } from '@/components/sidebar-chats/sidebar-chat-rows'

export type SidebarChatView = 'activity' | 'organized'

type SidebarChatPreference<T> = Readonly<{
  key: string
  parse: (raw: unknown) => T | null
  fallback: T
}>

const STORAGE_PREFIX = 'orca.overrides.sidebarChats.'
const EMPTY_IDS: readonly string[] = []
const ALL_PERIODS: readonly ActivityPeriod[] = ACTIVITY_PERIODS.map((period) => period.id)
const DEFAULT_SECTION_OPEN = sectionRecord((id) => SIDEBAR_SECTIONS[id].defaultOpen)
const DEFAULT_ROW_FIELDS: SidebarRowFields = {
  branch: true,
  pr: true,
  agent: true,
  location: true
}

function parseView(raw: unknown): SidebarChatView | null {
  switch (raw) {
    case 'activity':
    case 'inbox':
      return 'activity'
    case 'organized':
    case 'projects':
      return 'organized'
    default:
      return null
  }
}

function parseRecord(raw: unknown): Readonly<Record<string, unknown>> | null {
  return typeof raw === 'object' && raw !== null && !Array.isArray(raw)
    ? Object.fromEntries(Object.entries(raw))
    : null
}

function parseSectionOpen(raw: unknown): Readonly<Record<SidebarSectionId, boolean>> | null {
  const record = parseRecord(raw)
  if (!record) {
    return null
  }
  return sectionRecord((id) => {
    const stored = record[id]
    return typeof stored === 'boolean' ? stored : DEFAULT_SECTION_OPEN[id]
  })
}

function parsePeriods(raw: unknown): readonly ActivityPeriod[] | null {
  return Array.isArray(raw) ? ALL_PERIODS.filter((period) => raw.includes(period)) : null
}

function parseIds(raw: unknown): readonly string[] | null {
  return Array.isArray(raw) && raw.every((item) => typeof item === 'string') ? raw : null
}

function parseFlag(raw: unknown): boolean | null {
  return typeof raw === 'boolean' ? raw : null
}

function parseRowFields(raw: unknown): SidebarRowFields | null {
  const record = parseRecord(raw)
  if (!record) {
    return null
  }
  const flag = (name: keyof SidebarRowFields): boolean => {
    const stored = record[name]
    return typeof stored === 'boolean' ? stored : DEFAULT_ROW_FIELDS[name]
  }
  return {
    branch: flag('branch'),
    pr: flag('pr'),
    agent: flag('agent'),
    location: flag('location')
  }
}

type SidebarChatPreferenceValues = {
  view: SidebarChatView
  sectionOpen: Readonly<Record<SidebarSectionId, boolean>>
  periods: readonly ActivityPeriod[]
  collapsedGroups: readonly string[]
  splitByWorktree: boolean
  rowFields: SidebarRowFields
  botsOpen: boolean
}

export const SIDEBAR_CHAT_PREFERENCES: {
  [K in keyof SidebarChatPreferenceValues]: SidebarChatPreference<SidebarChatPreferenceValues[K]>
} = {
  view: {
    key: `${STORAGE_PREFIX}view`,
    parse: parseView,
    fallback: 'activity'
  },
  sectionOpen: {
    key: `${STORAGE_PREFIX}activitySections`,
    parse: parseSectionOpen,
    fallback: DEFAULT_SECTION_OPEN
  },
  periods: {
    key: `${STORAGE_PREFIX}periods`,
    parse: parsePeriods,
    fallback: ALL_PERIODS
  },
  collapsedGroups: {
    key: `${STORAGE_PREFIX}collapsed`,
    parse: parseIds,
    fallback: EMPTY_IDS
  },
  splitByWorktree: {
    key: `${STORAGE_PREFIX}splitByWorktree`,
    parse: parseFlag,
    fallback: false
  },
  rowFields: {
    key: `${STORAGE_PREFIX}rowFields`,
    parse: parseRowFields,
    fallback: DEFAULT_ROW_FIELDS
  },
  botsOpen: {
    key: `${STORAGE_PREFIX}botsOpen`,
    parse: parseFlag,
    fallback: false
  }
}

export type PreferenceValue<K extends keyof SidebarChatPreferenceValues> =
  SidebarChatPreferenceValues[K]

export function useSidebarChatPreference<K extends keyof SidebarChatPreferenceValues>(
  name: K
): readonly [PreferenceValue<K>, (next: PreferenceValue<K>) => void] {
  const preference: SidebarChatPreference<PreferenceValue<K>> = SIDEBAR_CHAT_PREFERENCES[name]
  return usePersistedState(preference.key, preference.parse, preference.fallback)
}

export type SidebarGroupCollapse = Readonly<{
  collapsed: ReadonlySet<string>
  toggle: (groupId: string) => void
  setAll: (groupIds: readonly string[], collapsed: boolean) => void
}>

export function useSidebarGroupCollapse(): SidebarGroupCollapse {
  const [ids, setIds] = useSidebarChatPreference('collapsedGroups')
  return React.useMemo(() => {
    const collapsed = new Set(ids)
    return {
      collapsed,
      toggle: (groupId) =>
        setIds(collapsed.has(groupId) ? ids.filter((id) => id !== groupId) : [...ids, groupId]),
      setAll: (groupIds, nextCollapsed) => {
        const others = ids.filter((id) => !groupIds.includes(id))
        setIds(nextCollapsed ? [...others, ...groupIds] : others)
      }
    }
  }, [ids, setIds])
}
