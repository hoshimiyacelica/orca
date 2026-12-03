import React from 'react'
import { usePersistedState } from '@/lib/local-preference'
import type { SidebarChatView } from '@/components/sidebar-chats/sidebar-chat-rows'

const VIEW_STORAGE_KEY = 'orca.overrides.sidebarChats.view'
const COLLAPSED_STORAGE_KEY = 'orca.overrides.sidebarChats.collapsed'
const EMPTY_IDS: readonly string[] = []

function parseView(raw: unknown): SidebarChatView | null {
  return raw === 'inbox' || raw === 'projects' ? raw : null
}

function parseIds(raw: unknown): readonly string[] | null {
  return Array.isArray(raw) && raw.every((item) => typeof item === 'string') ? raw : null
}

export function useSidebarChatView(): readonly [SidebarChatView, (next: SidebarChatView) => void] {
  return usePersistedState<SidebarChatView>(VIEW_STORAGE_KEY, parseView, 'projects')
}

export type SidebarProjectCollapse = Readonly<{
  collapsed: ReadonlySet<string>
  toggle: (projectId: string) => void
  setAll: (projectIds: readonly string[], collapsed: boolean) => void
}>

export function useSidebarProjectCollapse(): SidebarProjectCollapse {
  const [ids, setIds] = usePersistedState(COLLAPSED_STORAGE_KEY, parseIds, EMPTY_IDS)
  return React.useMemo(() => {
    const collapsed = new Set(ids)
    return {
      collapsed,
      toggle: (projectId) =>
        setIds(
          collapsed.has(projectId) ? ids.filter((id) => id !== projectId) : [...ids, projectId]
        ),
      setAll: (projectIds, nextCollapsed) => {
        const others = ids.filter((id) => !projectIds.includes(id))
        setIds(nextCollapsed ? [...others, ...projectIds] : others)
      }
    }
  }, [ids, setIds])
}
