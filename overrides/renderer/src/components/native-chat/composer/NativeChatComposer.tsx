import { forwardRef, useEffect, useMemo } from 'react'
import { useAppStore } from '@/store'
import { NativeChatTextAttachmentScope } from '@/components/native-chat/media/text/NativeChatTextAttachments'
import { NativeChatComposerPane } from '@/components/native-chat/composer/NativeChatComposerPane'
import type {
  NativeChatComposerHandle,
  NativeChatComposerProps
} from '@/components/native-chat/composer/native-chat-composer-types'
import {
  NativeChatComposerPillContext,
  type NativeChatComposerPillState
} from '@/components/native-chat/composer/native-chat-composer-pill-state'
import { createNativeChatComposerWorkspaceSelector } from '@/components/native-chat/composer/controls/native-chat-composer-workspace'
import { chatAccountHost } from '@/components/native-chat/composer/controls/composer-account-group'
import { pendingChatAccountOwner } from '@/lib/workspace/ownership/visible-account-surface'
import { runtimeRpcTargetForAuthorityKey } from '@/runtime/rpc/targets/runtime-client-target'
import type { RuntimeClientTarget } from '@shared/remote-runtime/host-catalog/runtime-client-target'
import { isTuiAgent } from '@shared/agent-launch/catalog/tui-agent-config'
import { draftSelectionFromSnapshot } from '@/features/thread-draft/thread-draft-model'
import { recordChatModelSelection } from '@/features/thread-draft/thread-draft-store'
import { THREAD_DRAFT_SCOPE_KEY } from '@/features/thread-draft/thread-draft-scope'

type StagedHostId = ReturnType<typeof pendingChatAccountOwner>['hostId']

function stagedAccountHost(hostId: StagedHostId): RuntimeClientTarget | null {
  return hostId === null ? null : runtimeRpcTargetForAuthorityKey(hostId)
}

function runtimeAccountHost(environmentId: string | null): RuntimeClientTarget {
  return environmentId === null ? { kind: 'local' } : { kind: 'environment', environmentId }
}

export const NativeChatComposer = forwardRef<NativeChatComposerHandle, NativeChatComposerProps>(
  function NativeChatComposer(props, ref): React.JSX.Element {
    const conversationStarted = (props.recallSource?.messages.length ?? 0) > 0
    const transport = props.structuredTransport
    const creationId = transport?.pendingCreationId
    const roomWithoutRecipient = props.room !== undefined && transport?.optionSnapshot.length === 0
    const accountsShown = transport !== undefined && !roomWithoutRecipient
    const stagedHostId = useAppStore((state) =>
      creationId ? pendingChatAccountOwner(state, creationId).hostId : null
    )
    const environmentId = transport?.runtimeEnvironmentId ?? null
    const worktreeId = transport?.worktreeId
    const selectChatPlace = useMemo(
      () =>
        createNativeChatComposerWorkspaceSelector(
          props.terminalTabId,
          { worktreeId, runtimeEnvironmentId: environmentId },
          creationId
        ),
      [props.terminalTabId, worktreeId, environmentId, creationId]
    )
    const chatPath = useAppStore((state) =>
      accountsShown ? (selectChatPlace(state).path ?? null) : null
    )
    const pillState = useMemo<NativeChatComposerPillState>(
      () => ({
        conversationStarted,
        accountHost: !accountsShown
          ? null
          : chatAccountHost(
              creationId ? stagedAccountHost(stagedHostId) : runtimeAccountHost(environmentId),
              chatPath
            )
      }),
      [conversationStarted, accountsShown, creationId, stagedHostId, environmentId, chatPath]
    )
    const chatSelection =
      transport && transport.sessionId !== THREAD_DRAFT_SCOPE_KEY && isTuiAgent(props.agent)
        ? draftSelectionFromSnapshot(props.agent, transport.optionSnapshot)
        : undefined
    const chatAgent = chatSelection?.agent
    const chatModel = chatSelection?.kind === 'model' ? chatSelection.modelId : undefined
    const chatEffort = chatSelection?.kind === 'model' ? chatSelection.effort : undefined
    useEffect(() => {
      recordChatModelSelection(
        props.terminalTabId,
        chatAgent && chatModel
          ? {
              kind: 'model',
              agent: chatAgent,
              modelId: chatModel,
              ...(chatEffort ? { effort: chatEffort } : {})
            }
          : undefined
      )
      return () => recordChatModelSelection(props.terminalTabId, undefined)
    }, [props.terminalTabId, chatAgent, chatModel, chatEffort])
    return (
      <NativeChatComposerPillContext.Provider value={pillState}>
        <NativeChatTextAttachmentScope enabled={Boolean(transport)}>
          <NativeChatComposerPane {...props} ref={ref} />
        </NativeChatTextAttachmentScope>
      </NativeChatComposerPillContext.Provider>
    )
  }
)
