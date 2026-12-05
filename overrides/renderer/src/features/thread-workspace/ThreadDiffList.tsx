import { FileTypeIcon } from '@/components/icons/FileTypeIcon'
import { DiffLineCounts } from '@/components/right-sidebar/source-control/listing/diff-line-counts'
import { ROW_HIGHLIGHT_CLASS } from '@/components/ui/flat-surface-classes'
import { useTranslate } from '@/i18n/use-translate'
import { cn } from '@/lib/class-names'
import { basename, dirname } from '@/lib/path'
import { STATUS_COLORS } from '@/lib/source-control/paths/git-path-decoration'
import { STATUS_LABELS } from '@shared/git/status/git-status-labels'
import type { GitStatusEntry } from '@shared/git/status/git-status-types'
import type { SourceControlDisplaySectionId } from '@shared/source-control/listing/source-control-section-order'
import {
  threadDiffEntryKey,
  type ThreadDiffWorkspace
} from '@/features/thread-workspace/use-thread-diff-source'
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
  onOpen,
  rowRef
}: {
  entry: GitStatusEntry
  onOpen: (entry: GitStatusEntry) => void
  rowRef: ThreadDiffRowRef
}): React.JSX.Element {
  const directory = dirname(entry.path)
  const entryKey = threadDiffEntryKey(entry)
  return (
    <button
      ref={(element) => rowRef(element, entryKey)}
      type="button"
      className={cn(
        'flex h-8 w-full min-w-0 items-center gap-2 rounded-[8px] px-2 text-left text-[13px] leading-[18px] outline-none focus-visible:ring-2 focus-visible:ring-ring',
        ROW_HIGHLIGHT_CLASS
      )}
      onClick={() => onOpen(entry)}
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

export function ThreadDiffList({
  workspace,
  onOpen,
  rowRef
}: {
  workspace: ThreadDiffWorkspace
  onOpen: (entry: GitStatusEntry) => void
  rowRef: ThreadDiffRowRef
}): React.JSX.Element {
  const t = useTranslate()
  if (workspace.sections.length === 0) {
    return (
      <p className="px-4 py-3 text-[13px] leading-[18px] text-muted-foreground">
        {t('overrides.threadPane.noChanges', 'This workspace has no uncommitted changes.')}
      </p>
    )
  }
  return (
    <div className="flex min-h-0 flex-1 flex-col overflow-y-auto p-2 scrollbar-sleek">
      {workspace.sections.map((section) => (
        <section key={section.id} className="flex flex-col gap-px pb-2 last:pb-0">
          <h3 className="flex h-7 items-center gap-1.5 px-2 text-[11px] font-medium text-muted-foreground">
            <span className="truncate">
              {t(SECTION_TITLES[section.id].key, SECTION_TITLES[section.id].fallback)}
            </span>
            <span className="tabular-nums">{section.items.length}</span>
          </h3>
          <ul className="flex flex-col gap-px">
            {section.items.map((entry) => (
              <li key={threadDiffEntryKey(entry)}>
                <ThreadDiffRow entry={entry} onOpen={onOpen} rowRef={rowRef} />
              </li>
            ))}
          </ul>
        </section>
      ))}
    </div>
  )
}
