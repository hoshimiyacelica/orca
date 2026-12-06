import { toast } from 'sonner'
import { useAppStore } from '@/store'
import type { AppState } from '@/store/types'
import { translate } from '@/i18n/i18n'
import { selectActiveTabForWorktree } from '@/store/slices/tabs/active-tab-selection'
import { readNewAgentTabDefault } from '@/components/terminal/keyboard-shortcuts/terminal-agent-tab-shortcut'
import { resolveDefaultAgentForWorktreeNewTab } from '@/lib/agent-session/launch/shortcuts/agent-tab-shortcuts'
import { readDetectedAgentsForWorktree } from '@/lib/agent-session/launch/inventory/agent-detection-target-inventory'
import { readHostModelCatalogSnapshot } from '@/runtime/native-chat/model-catalogs/host-model-catalog-snapshots'
import { structuredAgentSessionTargetForHost } from '@/runtime/native-chat/session-ownership/structured-agent-session-owner'
import { toRuntimeWorktreeSelector } from '@/runtime/rpc/targets/runtime-worktree-selector'
import { structuredLaunchSeedOptions } from '@shared/native-chat/input/session-options/native-chat-session-option-defaults'
import { isLocalExecutionHost } from '@shared/execution-host/execution-host'
import { createNonSecureContextUuid } from '@shared/identifiers/non-secure-context-uuid'
import type { TuiAgent } from '@shared/agent-launch/catalog/tui-agent'
import {
  catalogSelectionAvailability,
  draftSelectionFromOptions,
  resolveDraftModel,
  type DraftModelSelection,
  type ThreadDraftReason,
  type ThreadDraftTarget
} from '@/features/thread-draft/thread-draft-model'
import type { ResolvedThreadDraftTarget } from '@/features/thread-draft/thread-draft-target'
import {
  createThreadDraftNavigationGuard,
  type ThreadDraftNavigationKey
} from '@/features/thread-draft/thread-draft-navigation-guard'
import {
  clearThreadDraftBackgroundTabs,
  consumeThreadDraftBackgroundTab
} from '@/features/thread-draft/thread-draft-background-launch'
import {
  moveThreadDraftContent,
  type ThreadDraftContentStore
} from '@/features/thread-draft/thread-draft-scope'
import {
  readNativeChatComposerDraft,
  updateNativeChatComposerDraft
} from '@/components/native-chat/drafts/native-chat-composer-draft-store'
import {
  closeThreadDraft,
  readChatModelSelection,
  readThreadDraft,
  subscribeThreadDraft,
  updateThreadDraft,
  writeThreadDraft,
  type ThreadDraftState
} from '@/features/thread-draft/thread-draft-store'

function sameTarget(a: ThreadDraftTarget, b: ThreadDraftTarget): boolean {
  if (a.kind === 'unselected' || b.kind === 'unselected') {
    return a.kind === b.kind
  }
  return a.workspaceId === b.workspaceId && a.hostId === b.hostId
}

function draftSelection(
  state: AppState,
  target: ThreadDraftTarget,
  activeChat: DraftModelSelection | undefined,
  defaultAgent: TuiAgent | null
): DraftModelSelection | null {
  const agent = defaultAgent ?? activeChat?.agent
  if (!agent) {
    return null
  }
  const workspaceId = target.kind === 'workspace' ? target.workspaceId : null
  const runtime =
    target.kind === 'workspace' ? structuredAgentSessionTargetForHost(target.hostId) : null
  const detected = workspaceId ? readDetectedAgentsForWorktree(state, workspaceId) : null
  const isAvailable = (selection: DraftModelSelection): boolean => {
    if (detected && !detected.includes(selection.agent)) {
      return false
    }
    const catalog = runtime
      ? readHostModelCatalogSnapshot(runtime, selection.agent, {
          newLaunch: true,
          ...(workspaceId ? { worktree: toRuntimeWorktreeSelector(workspaceId) } : {}),
          seedsModel: false
        })
      : undefined
    return catalogSelectionAvailability(catalog)(selection)
  }
  const lastUsed =
    target.kind === 'workspace' && isLocalExecutionHost(target.hostId)
      ? draftSelectionFromOptions(agent, structuredLaunchSeedOptions(state.settings, agent))
      : undefined
  return resolveDraftModel({
    activeChat,
    lastUsed,
    providerDefault: { kind: 'provider-default', agent },
    isAvailable
  })
}

function activeChatSelection(state: AppState): DraftModelSelection | undefined {
  const activeId = state.activeWorktreeId
  const tab = activeId ? selectActiveTabForWorktree(state, activeId) : null
  return readChatModelSelection(tab?.id)
}

function defaultAgentFor(state: AppState, target: ThreadDraftTarget): TuiAgent | null {
  return target.kind === 'workspace' ? readNewAgentTabDefault(state, target.workspaceId) : null
}

function resolveAgentLater(draftId: string, target: ThreadDraftTarget): void {
  if (target.kind !== 'workspace') {
    return
  }
  const stillWanted = (): boolean => {
    const draft = readThreadDraft()
    return draft !== null && draft.id === draftId && sameTarget(draft.target, target)
  }
  void resolveDefaultAgentForWorktreeNewTab(useAppStore.getState, target.workspaceId).then(
    (agent) => {
      if (!stillWanted()) {
        return
      }
      if (!agent) {
        toast.message(
          translate(
            'auto.components.Terminal.5b2c1a9e44',
            'No agent CLI detected — install one or pick a default agent in Settings.'
          )
        )
        return
      }
      updateThreadDraft(draftId, (draft) =>
        draft.selection
          ? draft
          : {
              ...draft,
              agent,
              selection: draftSelection(useAppStore.getState(), draft.target, undefined, agent)
            }
      )
    },
    (error: unknown) => console.error('thread draft: default agent lookup failed', error)
  )
}

function navigationKey(state: AppState): ThreadDraftNavigationKey {
  const activeId = state.activeWorktreeId
  const tab = activeId ? selectActiveTabForWorktree(state, activeId) : null
  return {
    scope: [state.activeView, activeId ?? '', state.activePendingCreationId ?? ''].join('\u0000'),
    tabId: tab?.id ?? ''
  }
}

const navigationGuard = createThreadDraftNavigationGuard(
  closeThreadDraft,
  consumeThreadDraftBackgroundTab
)

const draftContentStore: ThreadDraftContentStore = {
  read: (scopeKey) => {
    const { text, document, pastedTextFiles } = readNativeChatComposerDraft(scopeKey)
    return { text, document, pastedTextFiles }
  },
  write: (scopeKey, { text, document, pastedTextFiles }) =>
    updateNativeChatComposerDraft(
      scopeKey,
      { text, document, pastedTextFiles: pastedTextFiles ?? {} },
      'immediate'
    ),
  clear: (scopeKey) =>
    updateNativeChatComposerDraft(
      scopeKey,
      { text: '', document: undefined, pastedTextFiles: {} },
      'immediate'
    )
}

let navigationWatch: (() => void) | null = null

function closeOnNavigation(): void {
  if (navigationWatch) {
    return
  }
  navigationGuard.reset(navigationKey(useAppStore.getState()))
  const stopStore = useAppStore.subscribe((state) => {
    navigationGuard.observe(navigationKey(state))
  })
  const stopDraft = subscribeThreadDraft(() => {
    if (readThreadDraft() === null) {
      stopStore()
      stopDraft()
      clearThreadDraftBackgroundTabs()
      navigationWatch = null
    }
  })
  navigationWatch = () => {
    stopStore()
    stopDraft()
  }
}

export function keepThreadDraftOpenDuring<T>(run: () => T): T {
  return navigationGuard.suspendDuring(run, () => navigationKey(useAppStore.getState()))
}

export function focusThreadDraft(): boolean {
  const existing = readThreadDraft()
  if (!existing) {
    return false
  }
  writeThreadDraft({ ...existing, focusRequest: existing.focusRequest + 1 })
  return true
}

export function openThreadDraft(resolved: ResolvedThreadDraftTarget): void {
  const existing = readThreadDraft()
  if (existing && sameTarget(existing.target, resolved.target)) {
    writeThreadDraft({ ...existing, focusRequest: existing.focusRequest + 1 })
    return
  }
  const state = useAppStore.getState()
  const selection = draftSelection(
    state,
    resolved.target,
    activeChatSelection(state),
    defaultAgentFor(state, resolved.target)
  )
  const draft: ThreadDraftState = {
    id: createNonSecureContextUuid(),
    target: resolved.target,
    reason: resolved.reason,
    agent: selection?.agent ?? null,
    selection,
    explicitSelection: false,
    options: {},
    focusRequest: (existing?.focusRequest ?? 0) + 1
  }
  if (existing) {
    clearThreadDraftBackgroundTabs()
  }
  writeThreadDraft(draft)
  closeOnNavigation()
  if (!selection) {
    resolveAgentLater(draft.id, draft.target)
  }
}

export function changeThreadDraftTarget(
  target: ThreadDraftTarget,
  reason: ThreadDraftReason
): void {
  const draft = readThreadDraft()
  if (!draft || sameTarget(draft.target, target)) {
    return
  }
  moveThreadDraftContent(draft.target, target, draftContentStore)
  const state = useAppStore.getState()
  const selection = draft.explicitSelection
    ? draft.selection
    : draftSelection(state, target, draft.selection ?? undefined, defaultAgentFor(state, target))
  writeThreadDraft({
    ...draft,
    target,
    reason,
    agent: selection?.agent ?? draft.agent,
    selection,
    focusRequest: draft.focusRequest + 1
  })
  if (!selection) {
    resolveAgentLater(draft.id, target)
  }
}

export function renewThreadDraft(draftId: string): void {
  updateThreadDraft(draftId, (draft) => ({
    ...draft,
    id: createNonSecureContextUuid(),
    focusRequest: draft.focusRequest + 1
  }))
}
