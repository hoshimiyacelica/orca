import { FileTypeIcon } from '@/components/icons/FileTypeIcon'
import { DiffLineCounts } from '@/components/right-sidebar/source-control/listing/diff-line-counts'
import { ROW_HIGHLIGHT_CLASS } from '@/components/ui/flat-surface-classes'
import { useIntlLocale, useTranslate } from '@/i18n/use-translate'
import { cn } from '@/lib/class-names'
import { basename, dirname } from '@/lib/path'
import { STATUS_COLORS } from '@/lib/source-control/paths/git-path-decoration'
import { STATUS_LABELS } from '@shared/git/status/git-status-labels'
import type { GitStatusEntry } from '@shared/git/status/git-status-types'
import type { SourceControlDisplaySectionId } from '@shared/source-control/listing/source-control-section-order'
import { threadDiffEntryKey } from '@/features/thread-workspace/thread-diff-selection'
import type { ThreadDiffWorkspace } from '@/features/thread-workspace/use-thread-diff-source'
import '@/i18n/ja-overrides-catalog'

const SECTION_TITLES: Record<SourceControlDisplaySectionId, { key: string; fallback: string }> = {
  conflicts: {
    key: 'auto.components.right.sidebar.SourceControl.conflictsSection',
    fallback: 'Conflicts'
  },
  staged: {
    key: 'auto.components.right.sidebar.SourceControl.48a003c1b1',
    fallback: 'Staged Changes'
  },
  unstaged: { key: 'auto.components.right.sidebar.SourceControl.d4ef4bafc5', fallback: 'Changes' }
}

type ThreadDiffRowRef = (element: HTMLButtonElement | null, entryKey: string) => void

function ThreadDiffRow({
  entry,
  entryKey,
  onOpen,
  rowRef
}: {
  entry: GitStatusEntry
  entryKey: string
  onOpen: () => void
  rowRef: ThreadDiffRowRef
}): React.JSX.Element {
  const directory = dirname(entry.path)
  return (
    <button
      ref={(element) => rowRef(element, entryKey)}
      type="button"
      className={cn(
        'flex h-8 w-full min-w-0 items-center gap-2 rounded-[8px] px-2 text-left text-[13px] leading-[18px] outline-none focus-visible:ring-2 focus-visible:ring-ring',
        ROW_HIGHLIGHT_CLASS
      )}
      onClick={onOpen}
    >
      <FileTypeIcon
        filePath={entry.path}
        className="size-3.5 shrink-0"
        style={{ color: STATUS_COLORS[entry.status] }}
      />
      <span className="min-w-0 flex-1 truncate">
        <span className="text-foreground">{basename(entry.path)}</span>
        {directory === '.' ? null : (
          <span className="ml-1.5 text-muted-foreground">{directory}</span>
        )}
      </span>
      <DiffLineCounts added={entry.added} removed={entry.removed} />
      <span
        className="w-3 shrink-0 text-center text-[11px] font-medium"
        style={{ color: STATUS_COLORS[entry.status] }}
      >
        {STATUS_LABELS[entry.status]}
      </span>
    </button>
  )
}

export function ThreadDiffNote({ text }: { text: string }): React.JSX.Element {
  return <p className="px-2 py-1 text-[13px] leading-[18px] text-muted-foreground">{text}</p>
}

function ThreadDiffTruncatedNote({ limit }: { limit: number }): React.JSX.Element {
  const t = useTranslate()
  const intlLocale = useIntlLocale()
  return (
    <ThreadDiffNote
      text={t(
        'auto.components.right.sidebar.SourceControl.tooManyChanges',
        'Too many changes detected. Only the first {{value0}} changes are shown.',
        { value0: limit.toLocaleString(intlLocale) }
      )}
    />
  )
}

export function ThreadDiffList({
  workspace,
  onOpen,
  rowRef
}: {
  workspace: ThreadDiffWorkspace
  onOpen: (workspace: ThreadDiffWorkspace, entry: GitStatusEntry) => void
  rowRef: ThreadDiffRowRef
}): React.JSX.Element {
  const t = useTranslate()
  if (workspace.sections.length === 0) {
    return (
      <ThreadDiffNote
        text={t('overrides.threadPane.noChanges', 'This workspace has no uncommitted changes.')}
      />
    )
  }
  return (
    <>
      {workspace.truncatedAt === null ? null : (
        <ThreadDiffTruncatedNote limit={workspace.truncatedAt} />
      )}
      {workspace.sections.map((section) => (
        <section key={section.id} className="flex flex-col gap-px pb-2 last:pb-0">
          <h3 className="flex h-7 items-center gap-1.5 px-2 text-[11px] font-medium text-muted-foreground">
            <span className="truncate">
              {t(SECTION_TITLES[section.id].key, SECTION_TITLES[section.id].fallback)}
            </span>
            <span className="tabular-nums">{section.items.length}</span>
          </h3>
          <ul className="flex flex-col gap-px">
            {section.items.map((entry) => {
              const entryKey = threadDiffEntryKey(workspace.worktreeId, entry)
              return (
                <li key={entryKey}>
                  <ThreadDiffRow
                    entry={entry}
                    entryKey={entryKey}
                    onOpen={() => onOpen(workspace, entry)}
                    rowRef={rowRef}
                  />
                </li>
              )
            })}
          </ul>
        </section>
      ))}
    </>
  )
}
