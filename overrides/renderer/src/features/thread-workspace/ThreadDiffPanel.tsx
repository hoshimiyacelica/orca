import { Suspense, useCallback, useEffect, useMemo } from 'react'
import { FileDiff } from 'lucide-react'
import { openUncommittedEntry as openUncommittedEntryInEditor } from '@upstream/components/right-sidebar/source-control/listing/open-uncommitted-entry'
import {
  ActivityBarButton,
  type ActivityBarItem
} from '@/components/right-sidebar/activity-bar/activity-bar-buttons'
import { attachedWorktreeOwnerKey } from '@/components/right-sidebar/folder-workspaces/folder-workspace-attached-worktrees'
import type { SourceControlScope } from '@/components/right-sidebar/source-control/panel/worktree-scope'
import { useWorktreeGitStatusObservation } from '@/components/right-sidebar/source-control/sync/use-worktree-git-status-observation'
import { sourceControlFileWatchRuntimeEnvironmentId } from '@/components/right-sidebar/source-control/sync/worktree-git-owner-target'
import { useSourceControlWatchConsumer } from '@/components/editor/external-changes/watching/source-control-watch-consumers'
import { lazyWithRetry as lazy } from '@/app-shell/startup/lazy-with-retry'
import { useTranslate } from '@/i18n/use-translate'
import { useAppStore } from '@/store/index'
import type { GitStatusEntry } from '@shared/git/status/git-status-types'
import { ThreadDiffList, ThreadDiffNote } from '@/features/thread-workspace/ThreadDiffList'
import {
  openThreadDock,
  selectThreadDiff,
  useThreadDock
} from '@/features/thread-workspace/thread-dock-store'
import {
  resolveThreadDiffEntry,
  threadDiffEntryKey
} from '@/features/thread-workspace/thread-diff-selection'
import {
  opensInEditorOnly,
  useActiveGitStatusWatched,
  useThreadDiffFolderTargets,
  useThreadDiffInFolderWorkspace,
  useThreadDiffStatus,
  useThreadDiffWorktreeTarget,
  type ThreadDiffTarget,
  type ThreadDiffWorkspace
} from '@/features/thread-workspace/use-thread-diff-source'
import '@/i18n/ja-overrides-catalog'

const ThreadDiffPreview = lazy(() => import('@/features/thread-workspace/ThreadDiffPreview'))

export const THREAD_DIFF_TAB_ID = 'plugin:orca.thread-diff'

type ThreadDiffRowRef = (element: HTMLButtonElement | null, entryKey: string) => void
type ThreadDiffOpen = (workspace: ThreadDiffWorkspace, entry: GitStatusEntry) => void

const rowFocusAfterBack = new Map<string, string>()
const shownPreviewByPaneKey = new Map<string, string>()

function leaveThreadDiffPreview(paneKey: string, entryKey: string): void {
  rowFocusAfterBack.set(paneKey, entryKey)
  selectThreadDiff(paneKey, null)
}

export function leaveShownThreadDiffPreview(paneKey: string): boolean {
  const entryKey = shownPreviewByPaneKey.get(paneKey)
  if (entryKey === undefined) {
    return false
  }
  leaveThreadDiffPreview(paneKey, entryKey)
  return true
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

function ThreadDiffUnavailable(): React.JSX.Element {
  const t = useTranslate()
  return (
    <div className="p-2">
      <ThreadDiffNote
        text={t(
          'overrides.threadPane.diffUnavailable',
          'Diff is available only in workspaces backed by a Git repository.'
        )}
      />
    </div>
  )
}

function ThreadDiffTargetList({
  target,
  onOpen,
  rowRef
}: {
  target: ThreadDiffTarget
  onOpen: ThreadDiffOpen
  rowRef: ThreadDiffRowRef
}): React.JSX.Element {
  const t = useTranslate()
  const status = useThreadDiffStatus(target)
  const body =
    status.kind === 'loading' ? (
      <ThreadDiffNote
        text={t('overrides.threadPane.diffLoading', 'Reading uncommitted changes…')}
      />
    ) : status.kind === 'error' ? (
      <ThreadDiffNote text={status.message} />
    ) : (
      <ThreadDiffList workspace={status.workspace} onOpen={onOpen} rowRef={rowRef} />
    )
  if (target.heading === null) {
    return body
  }
  return (
    <section className="flex flex-col pb-3 last:pb-0">
      <h2 className="flex h-8 min-w-0 items-center gap-1.5 px-2 text-[13px] leading-[18px]">
        <span className="truncate font-medium text-foreground">{target.heading.worktree}</span>
        <span className="truncate text-muted-foreground">{target.heading.repo}</span>
      </h2>
      {body}
    </section>
  )
}

function useShownEntry(
  paneKey: string,
  targets: readonly ThreadDiffTarget[]
): Readonly<{ target: ThreadDiffTarget; entry: GitStatusEntry }> | null {
  const selection = useThreadDock(paneKey)?.selection.diff ?? null
  const target =
    selection === null
      ? null
      : (targets.find((candidate) => candidate.worktreeId === selection.worktreeId) ?? null)
  const entry = useAppStore((state) =>
    target === null
      ? null
      : resolveThreadDiffEntry(state.gitStatusByWorktree[target.worktreeId], selection)
  )
  return target && entry ? { target, entry } : null
}

function ThreadDiffView({
  paneKey,
  targets
}: {
  paneKey: string
  targets: readonly ThreadDiffTarget[]
}): React.JSX.Element {
  const shown = useShownEntry(paneKey, targets)
  const shownKey = shown ? threadDiffEntryKey(shown.target.worktreeId, shown.entry) : null
  useEffect(() => {
    if (shownKey === null) {
      return
    }
    shownPreviewByPaneKey.set(paneKey, shownKey)
    return () => {
      if (shownPreviewByPaneKey.get(paneKey) === shownKey) {
        shownPreviewByPaneKey.delete(paneKey)
      }
    }
  }, [paneKey, shownKey])
  const focusReturnedRow = useCallback<ThreadDiffRowRef>(
    (element, entryKey) => {
      if (element && rowFocusAfterBack.get(paneKey) === entryKey) {
        rowFocusAfterBack.delete(paneKey)
        element.focus()
      }
    },
    [paneKey]
  )
  const openEntry = useCallback<ThreadDiffOpen>(
    (workspace, selected) => {
      if (opensInEditorOnly(selected)) {
        openUncommittedEntryInEditor(
          useAppStore.getState(),
          workspace.worktreeId,
          workspace.worktreePath,
          selected
        )
        return
      }
      selectThreadDiff(paneKey, {
        worktreeId: workspace.worktreeId,
        path: selected.path,
        area: selected.area
      })
    },
    [paneKey]
  )
  const back = useCallback(() => leaveShownThreadDiffPreview(paneKey), [paneKey])
  if (shown) {
    return (
      <Suspense fallback={null}>
        <ThreadDiffPreview
          paneKey={paneKey}
          target={shown.target}
          entry={shown.entry}
          onBack={back}
        />
      </Suspense>
    )
  }
  return (
    <div className="flex min-h-0 flex-1 flex-col overflow-y-auto p-2 scrollbar-sleek">
      {targets.map((target) => (
        <ThreadDiffTargetList
          key={`${target.executionHostId}::${target.worktreeId}`}
          target={target}
          onOpen={openEntry}
          rowRef={focusReturnedRow}
        />
      ))}
    </div>
  )
}

function ThreadDiffScopeObservation({ scope }: { scope: SourceControlScope }): null {
  useWorktreeGitStatusObservation(scope, { enabled: true })
  const connected = useAppStore(
    (state) =>
      !scope.repo.connectionId ||
      state.sshConnectionStates.get(scope.repo.connectionId)?.status === 'connected'
  )
  const huge = useAppStore((state) => state.gitStatusHugeByWorktree[scope.worktreeId] !== undefined)
  const runtimeEnvironmentId = useAppStore((state) =>
    sourceControlFileWatchRuntimeEnvironmentId(state, scope)
  )
  useSourceControlWatchConsumer(
    `thread-diff:${attachedWorktreeOwnerKey(scope)}`,
    connected && !huge && runtimeEnvironmentId !== undefined
      ? {
          worktreeId: scope.worktreeId,
          worktreePath: scope.worktree.path,
          connectionId: scope.repo.connectionId ?? undefined,
          runtimeEnvironmentId
        }
      : null
  )
  return null
}

function ThreadDiffWorktreePanel({ paneKey }: { paneKey: string }): React.JSX.Element {
  const target = useThreadDiffWorktreeTarget()
  const watchedUpstream = useActiveGitStatusWatched(target)
  const targets = useMemo(() => (target ? [target] : []), [target])
  if (!target) {
    return <ThreadDiffUnavailable />
  }
  return (
    <>
      {watchedUpstream ? null : (
        <ThreadDiffScopeObservation
          key={attachedWorktreeOwnerKey(target.scope)}
          scope={target.scope}
        />
      )}
      <ThreadDiffView paneKey={paneKey} targets={targets} />
    </>
  )
}

function ThreadDiffFolderPanel({ paneKey }: { paneKey: string }): React.JSX.Element {
  const targets = useThreadDiffFolderTargets()
  if (targets.length === 0) {
    return <ThreadDiffUnavailable />
  }
  return (
    <>
      {targets.map((target) => (
        <ThreadDiffScopeObservation
          key={attachedWorktreeOwnerKey(target.scope)}
          scope={target.scope}
        />
      ))}
      <ThreadDiffView paneKey={paneKey} targets={targets} />
    </>
  )
}

export function ThreadDiffPanel({ paneKey }: { paneKey: string }): React.JSX.Element {
  return useThreadDiffInFolderWorkspace() ? (
    <ThreadDiffFolderPanel paneKey={paneKey} />
  ) : (
    <ThreadDiffWorktreePanel paneKey={paneKey} />
  )
}
