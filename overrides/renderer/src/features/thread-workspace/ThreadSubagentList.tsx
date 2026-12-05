import { AgentChildRowContent } from '@/components/agent/status/AgentChildRowContent'
import { openNativeChatSubagent } from '@/components/native-chat/subagents/native-chat-open-subagent'
import { ROW_HIGHLIGHT_CLASS } from '@/components/ui/flat-surface-classes'
import { useTranslate } from '@/i18n/use-translate'
import { cn } from '@/lib/class-names'
import { useNow } from '@/lib/window-activity/use-now'
import type { AgentChildRowModel } from '@shared/agent-status/presentation/agent-child-row-model'
import '@/i18n/ja-overrides-catalog'

export function ThreadSubagentList({
  paneKey,
  rows
}: {
  paneKey: string
  rows: readonly AgentChildRowModel[]
}): React.JSX.Element {
  const t = useTranslate()
  const now = useNow(1000, rows.length > 0)
  if (rows.length === 0) {
    return (
      <p className="px-4 py-3 text-[13px] leading-[18px] text-muted-foreground">
        {t('overrides.threadPane.noSubagents', 'This chat has no subagents yet.')}
      </p>
    )
  }
  return (
    <ul
      data-thread-subagent-list=""
      className="flex min-h-0 flex-1 flex-col gap-px overflow-y-auto p-2 scrollbar-sleek"
    >
      {rows.map((row) => (
        <li key={row.id}>
          <button
            type="button"
            data-thread-subagent-row={row.providerId ?? row.id}
            className={cn(
              'flex h-8 w-full min-w-0 items-center gap-2 rounded-[8px] px-2 text-left text-[13px] leading-[18px] outline-none focus-visible:ring-2 focus-visible:ring-ring',
              ROW_HIGHLIGHT_CLASS
            )}
            onClick={() => openNativeChatSubagent(paneKey, row.providerId ?? row.id)}
          >
            <AgentChildRowContent
              row={row}
              now={now}
              leadClassName="text-foreground"
              trailClassName="text-muted-foreground"
              separator=" · "
              dotTitle={null}
            />
          </button>
        </li>
      ))}
    </ul>
  )
}
