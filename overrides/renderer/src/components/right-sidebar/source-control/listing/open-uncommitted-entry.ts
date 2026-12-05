import { openUncommittedEntry as openUncommittedEntryInEditor } from '@upstream/components/right-sidebar/source-control/listing/open-uncommitted-entry'
import type { GitStatusEntry } from '@shared/git/status/git-status-types'
import { detectLanguage } from '@shared/editor-language/editor-language-detect'
import type { AppState } from '@/store/types'
import { useAppStore } from '@/store/index'
import { selectActiveChatThreadPaneKey } from '@/features/thread-workspace/active-chat-thread'
import { selectThreadDiff } from '@/features/thread-workspace/thread-dock-store'
import {
  opensInEditorOnly,
  threadDiffShowsWorktree
} from '@/features/thread-workspace/use-thread-diff-source'

function opensAsEditableFile(entry: GitStatusEntry): boolean {
  return (
    detectLanguage(entry.path) === 'markdown' &&
    entry.area !== 'staged' &&
    (entry.status === 'added' || entry.status === 'untracked')
  )
}

function threadDiffPaneKey(
  worktreeId: string,
  entry: GitStatusEntry,
  options: Parameters<AppState['openDiff']>[5]
): string | null {
  const state = useAppStore.getState()
  if (
    !threadDiffShowsWorktree(state, worktreeId) ||
    options?.targetGroupId !== undefined ||
    opensInEditorOnly(entry) ||
    opensAsEditableFile(entry)
  ) {
    return null
  }
  return selectActiveChatThreadPaneKey(state)
}

export function openUncommittedEntry(
  state: Pick<AppState, 'trackConflictPath' | 'openConflictFile' | 'openFile' | 'openDiff'>,
  worktreeId: string,
  worktreePath: string,
  entry: GitStatusEntry,
  options: Parameters<AppState['openDiff']>[5] = {}
): void {
  const paneKey = threadDiffPaneKey(worktreeId, entry, options)
  if (paneKey === null) {
    openUncommittedEntryInEditor(state, worktreeId, worktreePath, entry, options)
    return
  }
  selectThreadDiff(paneKey, { worktreeId, path: entry.path, area: entry.area })
}
