import { Suspense, useCallback, useMemo } from 'react'
import { FileDiff } from 'lucide-react'
import { openUncommittedEntry as openUncommittedEntryInEditor } from '@upstream/components/right-sidebar/source-control/listing/open-uncommitted-entry'
import {
  ActivityBarButton,
  type ActivityBarItem
} from '@/components/right-sidebar/activity-bar/activity-bar-buttons'
import { lazyWithRetry as lazy } from '@/app-shell/startup/lazy-with-retry'
import { useTranslate } from '@/i18n/use-translate'
import { useAppStore } from '@/store/index'
import type { GitStatusEntry } from '@shared/git/status/git-status-types'
import { ThreadDiffList } from '@/features/thread-workspace/ThreadDiffList'
import {
  openThreadDock,
  selectThreadDiff,
  useThreadDock
} from '@/features/thread-workspace/thread-dock-store'
import {
  findThreadDiffEntry,
  opensInEditorOnly,
  threadDiffEntryKey,
  useThreadDiffSource,
  type ThreadDiffWorkspace
} from '@/features/thread-workspace/use-thread-diff-source'
import '@/i18n/ja-overrides-catalog'

const ThreadDiffPreview = lazy(() => import('@/features/thread-workspace/ThreadDiffPreview'))

export const THREAD_DIFF_TAB_ID = 'plugin:orca.thread-diff'

const rowFocusAfterBack = new Map<string, string>()

export function leaveThreadDiffPreview(paneKey: string, entryKey: string): void {
  rowFocusAfterBack.set(paneKey, entryKey)
  selectThreadDiff(paneKey, null)
}

export function ThreadDiffTab({
  paneKey,
  active
}: {
  paneKey: string
  active: boolean
}): React.JSX.Element {
  const t = useTranslate()
  const title = t('overrides.threadPane.diffTab', 'Diff')
  const item = useMemo<ActivityBarItem>(
    () => ({ id: THREAD_DIFF_TAB_ID, icon: FileDiff, title, shortcut: '' }),
    [title]
  )
  return (
    <ActivityBarButton
      item={item}
      layout="top"
      active={active}
      onClick={() => openThreadDock(paneKey, 'diff')}
    />
  )
}

function ThreadDiffNote({ text }: { text: string }): React.JSX.Element {
  return <p className="px-4 py-3 text-[13px] leading-[18px] text-muted-foreground">{text}</p>
}

function ThreadDiffWorkspaceView({
  paneKey,
  workspace
}: {
  paneKey: string
  workspace: ThreadDiffWorkspace
}): React.JSX.Element {
  const dock = useThreadDock(paneKey)
  const entry = findThreadDiffEntry(workspace, dock?.selection.diff ?? null)
  const focusReturnedRow = useCallback(
    (element: HTMLButtonElement | null, entryKey: string) => {
      if (element && rowFocusAfterBack.get(paneKey) === entryKey) {
        rowFocusAfterBack.delete(paneKey)
        element.focus()
      }
    },
    [paneKey]
  )
  const openEntry = useCallback(
    (selected: GitStatusEntry) => {
      if (opensInEditorOnly(selected)) {
        openUncommittedEntryInEditor(
          useAppStore.getState(),
          workspace.worktreeId,
          workspace.worktreePath,
          selected
        )
        return
      }
      selectThreadDiff(paneKey, { path: selected.path, area: selected.area })
    },
    [paneKey, workspace.worktreeId, workspace.worktreePath]
  )
  if (entry) {
    return (
      <Suspense fallback={null}>
        <ThreadDiffPreview
          paneKey={paneKey}
          workspace={workspace}
          entry={entry}
          onBack={() => leaveThreadDiffPreview(paneKey, threadDiffEntryKey(entry))}
        />
      </Suspense>
    )
  }
  return <ThreadDiffList workspace={workspace} onOpen={openEntry} rowRef={focusReturnedRow} />
}

export function ThreadDiffPanel({ paneKey }: { paneKey: string }): React.JSX.Element {
  const t = useTranslate()
  const source = useThreadDiffSource()
  switch (source.kind) {
    case 'unavailable':
      return (
        <ThreadDiffNote
          text={t(
            'overrides.threadPane.diffUnavailable',
            'Diff is available only in workspaces backed by a Git repository.'
          )}
        />
      )
    case 'loading':
      return (
        <ThreadDiffNote
          text={t('overrides.threadPane.diffLoading', 'Reading uncommitted changes…')}
        />
      )
    case 'error':
      return <ThreadDiffNote text={source.message} />
    case 'ready':
      return <ThreadDiffWorkspaceView paneKey={paneKey} workspace={source.workspace} />
  }
}
