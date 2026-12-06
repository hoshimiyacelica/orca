import type { UISlice } from '@/store/slices/ui/ui-slice-contract'

export {
  APP_RAIL_DESTINATION_IDS,
  APP_RAIL_WIDTH,
  WORKSPACE_LIST_REGION_ID,
  type AppRailDestinationId
} from '@upstream/components/app-rail/app-rail-layout'

export function selectAppRailVisible(_state: unknown): boolean {
  return false
}

export function selectAppRailAutoHide(_state: unknown): boolean {
  return false
}

export function selectAppRailWidth(_state: unknown): number {
  return 0
}

export function selectRailPageHidesWorkspaceList(_state: unknown): boolean {
  return false
}

export function selectWorkspaceListOpen(state: Pick<UISlice, 'sidebarOpen'>): boolean {
  return state.sidebarOpen
}
