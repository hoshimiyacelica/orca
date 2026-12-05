import React from 'react'
import { useAppStore } from '@/store'
import type { AppState } from '@/store/types'
import { getIndexedRepoMap } from '@/store/repos/repository-catalog-index'
import { readRuntimeStatuses } from '@/store/slices/runtime-status/views/runtime-status-owner'
import { buildVisibleWorktreeOptionsFromState } from '@/components/sidebar/worktree-list/listing/visible-worktree-options-from-state'
import { computeVisibleWorktrees } from '@/components/sidebar/worktree-list/listing/compute-visible-worktrees'
import { getVisibleWorkspaceHostIdSet } from '@/components/sidebar/worktree-list/listing/visible-worktree-host-scope'
import { getFolderWorkspaceHostId } from '@shared/folder-workspaces/folder-workspace-host-id'
import { getWorktreeHostIdentity } from '@shared/worktree/host-qualified-identity'
import { getFolderWorkspaceHostIdentity } from '@shared/folder-workspaces/folder-workspace-worktree'
import { useBotListedWorktreeIdentities } from '@/components/bots/use-bot-listed-worktree-identities'
import { isFolderWorkspaceFromOtherDevice } from '@shared/workspace-view/workspace-creator-visibility'

export type SidebarChatVisibility = Readonly<{
  worktreeIdentities: ReadonlySet<string>
  hiddenFolderWorkspaceIds: ReadonlySet<string>
}>

type VisibilityKey = Readonly<{
  worktreeIdentities: readonly string[]
  hiddenFolderWorkspaceIds: readonly string[]
}>

function selectVisibilityKey(state: AppState): string {
  const repoMap = getIndexedRepoMap(state.repos)
  const options = buildVisibleWorktreeOptionsFromState(state, readRuntimeStatuses(), repoMap)
  const worktreeIdentities = computeVisibleWorktrees(state.worktreesByRepo, [], options)
    .filter((worktree) => !worktree.isArchived)
    .map(getWorktreeHostIdentity)
    .sort()
  const visibleHostIds = getVisibleWorkspaceHostIdSet(state)
  const hiddenFolderWorkspaceIds = state.folderWorkspaces
    .filter(
      (folder) =>
        folder.isArchived ||
        (visibleHostIds !== null &&
          !visibleHostIds.has(getFolderWorkspaceHostId(folder, state.projectGroups))) ||
        (options.hideWorkspacesFromOtherDevices &&
          isFolderWorkspaceFromOtherDevice(folder, options.pairedDeviceIdsByEnvironment))
    )
    .map((folder) => folder.id)
    .sort()
  const key: VisibilityKey = { worktreeIdentities, hiddenFolderWorkspaceIds }
  return JSON.stringify(key)
}

export function useSidebarChatVisibility(): SidebarChatVisibility {
  const key = useAppStore(selectVisibilityKey)
  const botListed = useBotListedWorktreeIdentities()
  const folderWorkspaces = useAppStore((s) => s.folderWorkspaces)
  return React.useMemo(() => {
    const parsed: VisibilityKey = JSON.parse(key)
    const botListedFolderIds = folderWorkspaces
      .filter((folder) => botListed.has(getFolderWorkspaceHostIdentity(folder)))
      .map((folder) => folder.id)
    return {
      worktreeIdentities: new Set(
        parsed.worktreeIdentities.filter((identity) => !botListed.has(identity))
      ),
      hiddenFolderWorkspaceIds: new Set([...parsed.hiddenFolderWorkspaceIds, ...botListedFolderIds])
    }
  }, [key, botListed, folderWorkspaces])
}
