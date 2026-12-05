import { Suspense, useEffect, useRef, useState } from 'react'
import { ChevronLeft, ExternalLink } from 'lucide-react'
import { openUncommittedEntry as openUncommittedEntryInEditor } from '@upstream/components/right-sidebar/source-control/listing/open-uncommitted-entry'
import { DiffViewer, ImageDiffViewer } from '@/components/editor/editor-lazy-views'
import { DiffTooLargeNotice } from '@/components/editor/diff/large-files/DiffTooLargeNotice'
import { getDiffContentSignature } from '@/components/editor/diff/sections/diff-content-signature'
import {
  disposeUnattachedMonacoModelsByPathPrefixes,
  forgetDiffViewerModelPaths,
  getDiffViewerMonacoModelPathPrefixes
} from '@/components/editor/diff/monaco-view/diff-monaco-model-disposal'
import { FileTypeIcon } from '@/components/icons/FileTypeIcon'
import { DiffLineCounts } from '@/components/right-sidebar/source-control/listing/diff-line-counts'
import { Button } from '@/components/ui/button'
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip'
import { useTranslate } from '@/i18n/use-translate'
import { monaco } from '@/lib/editor/monaco/monaco-setup'
import { basename, dirname } from '@/lib/path'
import { STATUS_COLORS } from '@/lib/source-control/paths/git-path-decoration'
import {
  getRuntimeGitDiff,
  gitDiffEncodingFromSettings
} from '@/runtime/source-control/git/runtime-git-diff-client'
import { UNRESOLVED_GIT_HOST_ERROR } from '@/store/slices/editor/git/git-operation-target'
import { useAppStore } from '@/store/index'
import { detectLanguage } from '@shared/editor-language/editor-language-detect'
import type { GitDiffResult } from '@shared/git/diff/git-diff-compare-types'
import type { GitStatusEntry } from '@shared/git/status/git-status-types'
import { threadDiffEntryKey } from '@/features/thread-workspace/thread-diff-selection'
import {
  threadDiffGitContext,
  type ThreadDiffTarget
} from '@/features/thread-workspace/use-thread-diff-source'
import '@/i18n/ja-overrides-catalog'

type ThreadDiffRead =
  | Readonly<{ key: string; result: GitDiffResult }>
  | Readonly<{ key: string; error: string }>

async function readThreadDiff(
  target: ThreadDiffTarget,
  entry: GitStatusEntry
): Promise<GitDiffResult> {
  const context = threadDiffGitContext(target)
  if (!context) {
    throw new Error(UNRESOLVED_GIT_HOST_ERROR)
  }
  const staged = entry.area === 'staged'
  return getRuntimeGitDiff(
    context,
    {
      filePath: entry.path,
      staged,
      ...(staged && entry.status === 'renamed' && entry.oldPath ? { oldPath: entry.oldPath } : {})
    },
    { encoding: gitDiffEncodingFromSettings(useAppStore.getState().settings) }
  )
}

function entryRevision(target: ThreadDiffTarget, entry: GitStatusEntry): string {
  return JSON.stringify([
    target.worktreeId,
    target.worktreePath,
    target.executionHostId,
    entry.path,
    entry.area,
    entry.status,
    entry.oldPath,
    entry.added,
    entry.removed,
    entry.conflictKind,
    entry.conflictStatus,
    entry.submoduleRoot
  ])
}

function useThreadDiffRead(target: ThreadDiffTarget, entry: GitStatusEntry) {
  const key = threadDiffEntryKey(target.worktreeId, entry)
  const revision = entryRevision(target, entry)
  const latest = useRef({ target, entry })
  useEffect(() => {
    latest.current = { target, entry }
  })
  const [read, setRead] = useState<ThreadDiffRead | null>(null)
  useEffect(() => {
    let current = true
    readThreadDiff(latest.current.target, latest.current.entry).then(
      (result) => current && setRead({ key, result }),
      (error: unknown) =>
        current && setRead({ key, error: error instanceof Error ? error.message : String(error) })
    )
    return () => {
      current = false
    }
  }, [key, revision])
  return read?.key === key ? read : null
}

function useThreadDiffModelSweep(ownerKey: string, entryKey: string): void {
  useEffect(
    () => () => {
      window.setTimeout(() => {
        const prefixes = getDiffViewerMonacoModelPathPrefixes(ownerKey)
        disposeUnattachedMonacoModelsByPathPrefixes(monaco, [
          prefixes.originalModelPathPrefix,
          prefixes.modifiedModelPathPrefix
        ])
      }, 0)
    },
    [ownerKey, entryKey]
  )
  useEffect(() => () => forgetDiffViewerModelPaths(ownerKey), [ownerKey])
}

function CenteredNote({ title, detail }: { title: string; detail?: string }): React.JSX.Element {
  return (
    <div className="flex flex-1 items-center justify-center px-6 text-center">
      <div className="space-y-1">
        <div className="text-[13px] leading-[18px] text-muted-foreground">{title}</div>
        {detail ? (
          <div className="text-[11px] text-muted-foreground [overflow-wrap:anywhere]">{detail}</div>
        ) : null}
      </div>
    </div>
  )
}

function ThreadDiffBody({
  paneKey,
  entryKey,
  entry,
  read
}: {
  paneKey: string
  entryKey: string
  entry: GitStatusEntry
  read: ThreadDiffRead | null
}): React.JSX.Element {
  const t = useTranslate()
  const loading = (
    <CenteredNote title={t('auto.components.editor.EditorContent.c88c73a0d3', 'Loading diff...')} />
  )
  if (read === null) {
    return loading
  }
  if ('error' in read) {
    return (
      <CenteredNote
        title={t('overrides.threadPane.diffReadFailed', 'Could not read this diff.')}
        detail={read.error}
      />
    )
  }
  const { result } = read
  if (result.kind === 'binary') {
    if (result.tooLarge) {
      return <DiffTooLargeNotice forConnection={result.tooLargeForConnection} />
    }
    if (result.isImage) {
      return (
        <Suspense fallback={loading}>
          <ImageDiffViewer
            originalContent={result.originalContent}
            modifiedContent={result.modifiedContent}
            filePath={entry.path}
            mimeType={result.mimeType}
            sideBySide={false}
          />
        </Suspense>
      )
    }
    return (
      <CenteredNote
        title={t('auto.components.editor.EditorContent.78541e254e', 'Binary file changed')}
        detail={t(
          'auto.components.editor.EditorContent.8a0898ae4c',
          'Text diff is unavailable for this file.'
        )}
      />
    )
  }
  return (
    <Suspense fallback={loading}>
      <DiffViewer
        key={entryKey}
        modelKey={entryKey}
        modelOwnerKey={`thread-diff:${paneKey}`}
        originalModelKey={`${entryKey}:${getDiffContentSignature(result.originalContent)}`}
        modifiedModelKey={`${entryKey}:${getDiffContentSignature(result.modifiedContent)}`}
        originalContent={result.originalContent}
        modifiedContent={result.modifiedContent}
        largeDiffRenderLimit={result.largeDiffRenderLimit}
        language={detectLanguage(entry.path)}
        filePath={entry.path}
        relativePath={entry.path}
        sideBySide={false}
        editable={false}
      />
    </Suspense>
  )
}

export default function ThreadDiffPreview({
  paneKey,
  target,
  entry,
  onBack
}: {
  paneKey: string
  target: ThreadDiffTarget
  entry: GitStatusEntry
  onBack: () => void
}): React.JSX.Element {
  const t = useTranslate()
  const entryKey = threadDiffEntryKey(target.worktreeId, entry)
  const read = useThreadDiffRead(target, entry)
  useThreadDiffModelSweep(`thread-diff:${paneKey}`, entryKey)
  const directory = dirname(entry.path)
  const backLabel = t('overrides.threadPane.diffBack', 'Back to changes')
  const openLabel = t('overrides.threadPane.diffOpenInEditor', 'Open in editor')
  return (
    <div className="flex min-h-0 flex-1 flex-col" data-thread-diff-preview="">
      <TooltipProvider>
        <div className="flex h-10 shrink-0 items-center gap-1.5 px-2">
          <Tooltip>
            <TooltipTrigger asChild>
              <Button variant="ghost" size="icon-xs" aria-label={backLabel} onClick={onBack}>
                <ChevronLeft className="size-3.5" />
              </Button>
            </TooltipTrigger>
            <TooltipContent>{backLabel}</TooltipContent>
          </Tooltip>
          <FileTypeIcon
            filePath={entry.path}
            className="size-3.5 shrink-0"
            style={{ color: STATUS_COLORS[entry.status] }}
          />
          <span className="min-w-0 flex-1 truncate text-[13px] leading-[18px]" title={entry.path}>
            <span className="text-foreground">{basename(entry.path)}</span>
            {directory === '.' ? null : (
              <span className="ml-1.5 text-muted-foreground">{directory}</span>
            )}
            {entry.oldPath ? (
              <span className="ml-1.5 text-muted-foreground">← {entry.oldPath}</span>
            ) : null}
          </span>
          <DiffLineCounts added={entry.added} removed={entry.removed} />
          <Tooltip>
            <TooltipTrigger asChild>
              <Button
                variant="ghost"
                size="icon-xs"
                aria-label={openLabel}
                onClick={() =>
                  openUncommittedEntryInEditor(
                    useAppStore.getState(),
                    target.worktreeId,
                    target.worktreePath,
                    entry
                  )
                }
              >
                <ExternalLink className="size-3.5" />
              </Button>
            </TooltipTrigger>
            <TooltipContent>{openLabel}</TooltipContent>
          </Tooltip>
        </div>
      </TooltipProvider>
      <div className="flex min-h-0 flex-1 flex-col">
        <ThreadDiffBody paneKey={paneKey} entryKey={entryKey} entry={entry} read={read} />
      </div>
    </div>
  )
}
