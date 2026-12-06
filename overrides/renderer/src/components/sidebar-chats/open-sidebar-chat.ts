import { useAppStore } from '@/store'
import { activateAndRevealWorkspace } from '@/lib/workspace/activation/worktree-activation'
import { activateStructuredAgentSessionTab } from '@/lib/agent-session/structured-agent-session-tab-activation'
import {
  structuredAgentSessionOwnerForTab,
  structuredAgentSessionTargetForHost
} from '@/runtime/native-chat/session-ownership/structured-agent-session-owner'
import type { StructuredThreadAddress } from '@/components/sidebar-chats/sidebar-chat-rows'
import { closeThreadDraft } from '@/features/thread-draft/thread-draft-store'

export function openSidebarChat(address: StructuredThreadAddress): boolean {
  const state = useAppStore.getState()
  const tab = state.unifiedTabsByWorktree[address.workspaceId]?.find(
    (candidate) => candidate.id === address.tabId && candidate.contentType === 'agent-session'
  )
  if (!tab) {
    return false
  }
  const owner = structuredAgentSessionOwnerForTab(state, tab)
  const target = structuredAgentSessionTargetForHost(owner)
  if (!target) {
    return false
  }
  const activated = activateAndRevealWorkspace(address.workspaceId, {
    ...(owner ? { executionHostId: owner } : {}),
    revealInSidebar: false,
    clearSidebarFilters: false
  })
  if (activated === false) {
    return false
  }
  closeThreadDraft()
  return activateStructuredAgentSessionTab({
    worktreeId: address.workspaceId,
    tabId: tab.id,
    target,
    flashPane: true
  })
}
