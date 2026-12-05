import { useMemo } from 'react'
import { useAgentStatus } from '@/runtime/agent-status/use-agent-status'
import { useStructuredSessionChildRowContext } from '@/components/native-chat/tools/tasks/use-structured-session-child-row-context'
import {
  buildAgentChildRowModels,
  buildLegacyAgentChildRowModels,
  flattenAgentChildRowModels,
  type AgentChildRowModel
} from '@shared/agent-status/presentation/agent-child-row-model'
import { agentChildWorkIsRunning } from '@shared/agent-status/child-work/agent-child-work-listing'

export type ThreadSubagentRows = Readonly<{
  rows: readonly AgentChildRowModel[]
  running: number
}>

const NO_ROWS: ThreadSubagentRows = { rows: [], running: 0 }

function ownsLiveWork(row: AgentChildRowModel): boolean {
  return row.owned.some((owned) => !owned.settled || ownsLiveWork(owned))
}

function isThreadSubagentRunning(row: AgentChildRowModel): boolean {
  return agentChildWorkIsRunning({ settled: row.settled, ownsLiveWork: ownsLiveWork(row) })
}

export function useThreadSubagentRows(paneKey: string | null): ThreadSubagentRows {
  const parent = useAgentStatus(paneKey)
  const context = useStructuredSessionChildRowContext(paneKey ?? '', paneKey !== null)
  const children = parent?.children
  const legacy = parent?.subagents
  return useMemo(() => {
    if (!context || (children === undefined && legacy === undefined)) {
      return NO_ROWS
    }
    const tree =
      children !== undefined
        ? buildAgentChildRowModels(children, context)
        : buildLegacyAgentChildRowModels(legacy ?? [], context)
    const rows = flattenAgentChildRowModels(tree).filter((row) => row.kind === 'agent')
    return rows.length === 0
      ? NO_ROWS
      : { rows, running: rows.filter(isThreadSubagentRunning).length }
  }, [children, context, legacy])
}
