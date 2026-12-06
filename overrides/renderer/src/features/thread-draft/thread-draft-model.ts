import type { TuiAgent } from '@shared/agent-launch/catalog/tui-agent'
import type { ExecutionHostId } from '@shared/execution-host/execution-host'
import type { AgentSessionModelCatalogResult } from '@shared/agent-session/agent-session-model-catalog-wire'
import type { LaunchAgentInNewTabArgs } from '@/lib/agent-session/launch/new-tab/launch-agent-in-new-tab-args'
import type { SessionOptionDescriptor } from '@shared/native-chat/input/native-chat-session-options'

export type DraftModelSelection =
  | { kind: 'provider-default'; agent: TuiAgent }
  | { kind: 'model'; agent: TuiAgent; modelId: string; effort?: string }

export type ThreadDraftWorkspaceTarget = Readonly<{
  kind: 'workspace'
  workspaceId: string
  hostId: ExecutionHostId
  label: string
}>

export type ThreadDraftTarget = { kind: 'unselected' } | ThreadDraftWorkspaceTarget

export type ThreadDraftReason = 'scope' | 'recent' | 'group' | 'picked' | 'none'

export type ThreadDraftInput = Readonly<{ text: string }>

export type ThreadDraft = Readonly<{
  id: string
  target: ThreadDraftTarget
  selection: DraftModelSelection
  options: Readonly<Record<string, string>>
  input: ThreadDraftInput
}>

export type ThreadDraftMode = 'foreground' | 'background'

export function resolveDraftModel(input: {
  projectDefault?: DraftModelSelection
  activeChat?: DraftModelSelection
  lastUsed?: DraftModelSelection
  providerDefault: DraftModelSelection
  isAvailable: (selection: DraftModelSelection) => boolean
}): DraftModelSelection {
  const candidates = [input.projectDefault, input.activeChat, input.lastUsed].filter(
    (candidate): candidate is DraftModelSelection => candidate !== undefined
  )
  for (const candidate of candidates) {
    if (input.isAvailable(candidate)) {
      return candidate
    }
    if (candidate.kind === 'model' && candidate.effort !== undefined) {
      const { effort: _effort, ...withoutEffort } = candidate
      if (input.isAvailable(withoutEffort)) {
        return withoutEffort
      }
    }
  }
  return input.providerDefault
}

export function catalogSelectionAvailability(
  catalog: AgentSessionModelCatalogResult | undefined
): (selection: DraftModelSelection) => boolean {
  return (selection) => {
    if (selection.kind === 'provider-default' || !catalog || catalog.origin === 'unknown') {
      return true
    }
    const model = catalog.models.find((candidate) => candidate.id === selection.modelId)
    if (!model) {
      return false
    }
    if (selection.effort === undefined || model.effortsKnown === false) {
      return true
    }
    return [...model.efforts, ...(model.chatEfforts ?? [])].some(
      (choice) => choice.value === selection.effort
    )
  }
}

export function draftSelectionFromOptions(
  agent: TuiAgent,
  options: Readonly<Record<string, string>> | undefined
): DraftModelSelection | undefined {
  const modelId = options?.model
  if (!modelId) {
    return undefined
  }
  const effort = options.effort
  return effort ? { kind: 'model', agent, modelId, effort } : { kind: 'model', agent, modelId }
}

function selectedValue(
  snapshot: readonly SessionOptionDescriptor[],
  id: string
): string | undefined {
  const descriptor = snapshot.find((option) => option.id === id)
  return descriptor?.kind.type === 'select' ? descriptor.kind.currentValue : undefined
}

export function draftSelectionFromSnapshot(
  agent: TuiAgent,
  snapshot: readonly SessionOptionDescriptor[]
): DraftModelSelection | undefined {
  const model = selectedValue(snapshot, 'model')
  const effort = selectedValue(snapshot, 'effort')
  return draftSelectionFromOptions(agent, {
    ...(model ? { model } : {}),
    ...(effort ? { effort } : {})
  })
}

export function threadDraftLaunchOptions(draft: ThreadDraft): Readonly<Record<string, string>> {
  return draftOptionPicks(draft.selection, draft.options)
}

export function draftOptionPicks(
  selection: DraftModelSelection | null,
  options: Readonly<Record<string, string>>
): Readonly<Record<string, string>> {
  const { model: _model, effort: _effort, ...rest } = options
  if (selection?.kind !== 'model') {
    return rest
  }
  return selection.effort === undefined
    ? { ...rest, model: selection.modelId }
    : { ...rest, model: selection.modelId, effort: selection.effort }
}

export function threadDraftSendable(draft: ThreadDraft): draft is SendableThreadDraft {
  return draft.target.kind === 'workspace' && draft.input.text.trim() !== ''
}

export type SendableThreadDraft = ThreadDraft & { target: ThreadDraftWorkspaceTarget }

export function threadDraftLaunchArgs(input: {
  draft: SendableThreadDraft
  mode: ThreadDraftMode
  requestId: string
  context?: Pick<LaunchAgentInNewTabArgs, 'groupId' | 'focusIntent'>
}): LaunchAgentInNewTabArgs {
  const { draft, mode, requestId, context } = input
  const options = threadDraftLaunchOptions(draft)
  return {
    requestId,
    agent: draft.selection.agent,
    worktreeId: draft.target.workspaceId,
    workspaceExecutionHostId: draft.target.hostId,
    preferredSurface: 'chat',
    prompt: draft.input.text,
    activate: mode === 'foreground',
    ...(Object.keys(options).length > 0 ? { chatSessionOptions: options } : {}),
    ...(context?.groupId ? { groupId: context.groupId } : {}),
    ...(context?.focusIntent ? { focusIntent: context.focusIntent } : {})
  }
}
