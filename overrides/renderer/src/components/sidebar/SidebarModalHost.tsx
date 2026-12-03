import React from 'react'
import { lazyWithRetry } from '@/app-shell/startup/lazy-with-retry'
import type { AppState } from '@/store/types'
import {
  closeProjectEdit,
  useRequestedProjectEdit
} from '@/components/project-edit/project-edit-request'

const WorktreeMetaDialog = lazyWithRetry(
  () => import('@/components/sidebar/workspace-card/metadata/WorktreeMetaDialog')
)
const RemoveFolderDialog = lazyWithRetry(
  () => import('@/components/sidebar/workspace-actions/deletion/RemoveFolderDialog')
)
const SleepTwinWorkspaceDialog = lazyWithRetry(
  () => import('@/components/sidebar/workspace-actions/sleep/SleepTwinWorkspaceDialog')
)
const WorktreeVisibilityDialog = lazyWithRetry(
  () => import('@/components/sidebar/workspace-visibility/dialog/WorktreeVisibilityDialog')
)
const OrcaYamlTrustDialog = lazyWithRetry(
  () => import('@/components/sidebar/workspace-creation/hook-trust/OrcaYamlTrustDialog')
)
const ForgetSshWorkspaceDialog = lazyWithRetry(
  () => import('@/components/sidebar/workspace-actions/deletion/ForgetSshWorkspaceDialog')
)
const EditProjectDialog = lazyWithRetry(() => import('@/components/project-edit/EditProjectDialog'))

export function SidebarModalHost({
  activeModal
}: {
  activeModal: AppState['activeModal']
}): React.JSX.Element {
  const projectEditRepo = useRequestedProjectEdit()
  return (
    <React.Suspense fallback={null}>
      {activeModal === 'edit-meta' ? <WorktreeMetaDialog /> : null}
      {activeModal === 'confirm-remove-folder' ? <RemoveFolderDialog /> : null}
      {activeModal === 'confirm-sleep-twin' ? <SleepTwinWorkspaceDialog /> : null}
      {activeModal === 'worktree-visibility' ? <WorktreeVisibilityDialog /> : null}
      {activeModal === 'confirm-orca-yaml-hooks' ? <OrcaYamlTrustDialog /> : null}
      {activeModal === 'forget-ssh-workspace' ? <ForgetSshWorkspaceDialog /> : null}
      {projectEditRepo ? (
        <EditProjectDialog repo={projectEditRepo} onClose={closeProjectEdit} />
      ) : null}
    </React.Suspense>
  )
}
