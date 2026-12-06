import { useEffect, useMemo, useState } from 'react'
import { useAppStore } from '@/store'
import { callStructuredAgentSession } from '@/runtime/native-chat/requests/structured-agent-session-call'
import { structuredAgentSessionTargetForHost } from '@/runtime/native-chat/session-ownership/structured-agent-session-owner'
import { firstFrameOptionState } from '@/components/native-chat/session/options/structured/structured-agent-session-option-first-frame'
import { recordHostModelCatalogSnapshot } from '@/runtime/native-chat/model-catalogs/host-model-catalog-snapshots'
import { structuredAgentSessionHostKey } from '@/runtime/native-chat/host-capabilities/structured-agent-session-host-capability'
import { toRuntimeWorktreeSelector } from '@/runtime/rpc/targets/runtime-worktree-selector'
import { structuredAgentSessionSeedCatalog } from '@shared/agent-session/options/model-catalog/structured-agent-session-seed-catalog'
import {
  applyStructuredAgentSessionModelCatalog,
  settleStructuredAgentSessionBuiltinCatalog,
  type StructuredAgentSessionOptionState
} from '@shared/agent-session/options/structured-agent-session-options'
import { structuredLaunchSeedOptions } from '@shared/native-chat/input/session-options/native-chat-session-option-defaults'
import { joinHostModelListingWait } from '@shared/agent-session/options/model-catalog/host-model-listing-waits'
import {
  structuredAgentSessionOptionView,
  structuredAgentSessionShownSnapshot
} from '@shared/agent-session/options/view/structured-agent-session-option-view'
import { encodeStructuredAgentSessionOptionValue } from '@shared/agent-session/options/selection/structured-agent-session-option-codec'
import { isLocalExecutionHost } from '@shared/execution-host/execution-host'
import type { AgentSessionModelCatalogResult } from '@shared/agent-session/agent-session-wire'
import type {
  SessionOptionDescriptor,
  SessionOptionsSurface
} from '@shared/native-chat/input/native-chat-session-options'
import {
  draftOptionPicks,
  type DraftModelSelection
} from '@/features/thread-draft/thread-draft-model'
import {
  updateThreadDraft,
  type ThreadDraftState
} from '@/features/thread-draft/thread-draft-store'

function shownModel(snapshot: readonly SessionOptionDescriptor[]): string | undefined {
  const model = snapshot.find((option) => option.id === 'model')
  return model?.kind.type === 'select' ? model.kind.currentValue : undefined
}

function pickedSelection(
  draft: ThreadDraftState,
  id: string,
  value: string,
  snapshot: readonly SessionOptionDescriptor[]
): DraftModelSelection | null {
  if (!draft.agent) {
    return null
  }
  if (id === 'model') {
    return { kind: 'model', agent: draft.agent, modelId: value }
  }
  const modelId = draft.selection?.kind === 'model' ? draft.selection.modelId : shownModel(snapshot)
  return modelId ? { kind: 'model', agent: draft.agent, modelId, effort: value } : null
}

export function useThreadDraftOptions(draft: ThreadDraftState): {
  surface: SessionOptionsSurface
  snapshot: SessionOptionDescriptor[]
} {
  const agent = draft.agent
  const hostId = draft.target.kind === 'workspace' ? draft.target.hostId : undefined
  const worktreeId = draft.target.kind === 'workspace' ? draft.target.workspaceId : undefined
  const target = useMemo(() => structuredAgentSessionTargetForHost(hostId), [hostId])
  const key = JSON.stringify([hostId, agent, worktreeId])
  const [catalog, setCatalog] = useState<{
    key: string
    state: StructuredAgentSessionOptionState
  } | null>(null)
  const [demand, setDemand] = useState(0)
  const settings = useAppStore((s) => s.settings)
  const launchSeed = useMemo(
    () =>
      agent && isLocalExecutionHost(hostId)
        ? structuredLaunchSeedOptions(settings, agent)
        : undefined,
    [agent, hostId, settings]
  )
  const seedsModel = launchSeed?.model !== undefined
  const seed = useMemo(
    () =>
      agent && target
        ? firstFrameOptionState(agent, target, {
            newLaunch: true,
            ...(worktreeId ? { worktree: toRuntimeWorktreeSelector(worktreeId) } : {}),
            seedsModel
          })
        : null,
    [agent, seedsModel, target, worktreeId]
  )
  useEffect(() => {
    if (!agent || !target || !seed) {
      return
    }
    return joinHostModelListingWait(
      `${structuredAgentSessionHostKey(target)}\u0000${agent}\u0000${key}`,
      () =>
        callStructuredAgentSession<AgentSessionModelCatalogResult>(
          target,
          'agentSession.modelCatalog',
          { agent, ...(worktreeId ? { worktree: worktreeId } : {}), waitForListing: true }
        ),
      (answer) => {
        if (answer && worktreeId) {
          recordHostModelCatalogSnapshot(
            target,
            agent,
            toRuntimeWorktreeSelector(worktreeId),
            answer
          )
        }
        setCatalog((previous) => ({
          key,
          state: answer
            ? applyStructuredAgentSessionModelCatalog(
                seed,
                structuredAgentSessionSeedCatalog(agent),
                answer,
                { newLaunch: true }
              )
            : settleStructuredAgentSessionBuiltinCatalog(
                previous?.key === key ? previous.state : seed,
                false
              )
        }))
      }
    )
  }, [agent, demand, key, seed, target, worktreeId])
  const state = catalog?.key === key ? catalog.state : seed
  const picks = useMemo(
    () => draftOptionPicks(draft.selection, draft.options),
    [draft.selection, draft.options]
  )
  const snapshot = useMemo(
    () =>
      state
        ? structuredAgentSessionShownSnapshot(
            structuredAgentSessionOptionView(state, launchSeed, picks)
          )
        : [],
    [launchSeed, picks, state]
  )
  const draftId = draft.id
  const surface = useMemo<SessionOptionsSurface>(
    () => ({
      getSnapshot: () => snapshot,
      demandModelCatalog: () => setDemand((count) => count + 1),
      setOption: async (id, value) => {
        const encoded = encodeStructuredAgentSessionOptionValue(id, value)
        if (encoded === null || !snapshot.some((option) => option.id === id && option.settable)) {
          return { snapshot }
        }
        updateThreadDraft(draftId, (current) => {
          if (id !== 'model' && id !== 'effort') {
            return { ...current, options: { ...current.options, [id]: encoded } }
          }
          const selection = pickedSelection(current, id, encoded, snapshot)
          return selection ? { ...current, selection, explicitSelection: true } : current
        })
        return { snapshot }
      },
      invokeAction: async () => ({ snapshot }),
      subscribe: () => () => {}
    }),
    [draftId, snapshot]
  )
  return { surface, snapshot }
}
