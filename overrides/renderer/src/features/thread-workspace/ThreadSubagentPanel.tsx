import { useCallback, useMemo } from 'react'
import { UsersRound } from 'lucide-react'
import {
  ActivityBarButton,
  type ActivityBarItem
} from '@/components/right-sidebar/activity-bar/activity-bar-buttons'
import { useTranslate } from '@/i18n/use-translate'
import { ThreadSubagentList } from '@/features/thread-workspace/ThreadSubagentList'
import {
  openThreadDock,
  publishThreadSubagentSlot,
  useThreadDock
} from '@/features/thread-workspace/thread-dock-store'
import { useThreadSubagentRows } from '@/features/thread-workspace/use-thread-subagent-rows'
import '@/i18n/ja-overrides-catalog'

export const THREAD_SUBAGENT_TAB_ID = 'plugin:orca.thread-subagent'

export function ThreadSubagentTab({
  paneKey,
  active
}: {
  paneKey: string
  active: boolean
}): React.JSX.Element {
  const t = useTranslate()
  const title = t('overrides.threadPane.subagentTab', 'Subagents')
  const item = useMemo<ActivityBarItem>(
    () => ({ id: THREAD_SUBAGENT_TAB_ID, icon: UsersRound, title, shortcut: '' }),
    [title]
  )
  return (
    <ActivityBarButton
      item={item}
      layout="top"
      active={active}
      onClick={() => openThreadDock(paneKey, 'subagent')}
    />
  )
}

export function ThreadSubagentPanel({ paneKey }: { paneKey: string }): React.JSX.Element {
  const dock = useThreadDock(paneKey)
  const { rows } = useThreadSubagentRows(paneKey)
  const selected = dock?.selection.subagent != null
  const attachSlot = useCallback(
    (element: HTMLDivElement | null) =>
      publishThreadSubagentSlot(element ? { paneKey, element } : null),
    [paneKey]
  )
  return (
    <>
      <div hidden={selected} className={selected ? undefined : 'flex min-h-0 flex-1 flex-col'}>
        <ThreadSubagentList paneKey={paneKey} rows={rows} />
      </div>
      {selected ? <div ref={attachSlot} className="min-h-0 flex-1" /> : null}
    </>
  )
}
