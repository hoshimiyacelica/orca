import React from 'react'
import { ChevronDown, Folder } from 'lucide-react'
import { useAppStore } from '@/store'
import { cn } from '@/lib/class-names'
import { useTranslate, type Translate } from '@/i18n/use-translate'
import { NativeChatComposer } from '@/components/native-chat/composer/NativeChatComposer'
import type { NativeChatComposerHandle } from '@/components/native-chat/composer/native-chat-composer-types'
import type { NativeChatStructuredComposerTransport } from '@/components/native-chat/composer/submit/native-chat-structured-composer-transport'
import { useNativeChatComposerError } from '@/components/native-chat/composer/controls/use-native-chat-composer-notice'
import type { NativeChatComposerNotice } from '@/components/native-chat/composer/controls/native-chat-composer-notice'
import { NATIVE_CHAT_APPEARANCE_ROOT_CLASS } from '@/components/native-chat/appearance/native-chat-appearance-style'
import { useNativeChatStoreAppearanceStyle } from '@/components/native-chat/appearance/use-native-chat-store-appearance-style'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger
} from '@/components/ui/dropdown-menu'
import { CONTROL_HEIGHT, FOCUS_RING_CLASS } from '@/components/ui/flat-surface-classes'
import { ProjectGlyph } from '@/components/sidebar-chats/ProjectGlyph'
import { withoutHiddenRepos } from '@shared/project/catalog/hidden-projects'
import { createNonSecureContextUuid } from '@shared/identifiers/non-secure-context-uuid'
import { isLocalExecutionHost, parseExecutionHostId } from '@shared/execution-host/execution-host'
import {
  threadDraftSendable,
  type ThreadDraft,
  type ThreadDraftWorkspaceTarget
} from '@/features/thread-draft/thread-draft-model'
import { folderDraftTarget, projectDraftTarget } from '@/features/thread-draft/thread-draft-target'
import {
  closeThreadDraft,
  readThreadDraft,
  useThreadDraft,
  type ThreadDraftState
} from '@/features/thread-draft/thread-draft-store'
import {
  THREAD_DRAFT_SCOPE_KEY,
  threadDraftScopeKey
} from '@/features/thread-draft/thread-draft-scope'
import {
  changeThreadDraftTarget,
  renewThreadDraft
} from '@/features/thread-draft/open-thread-draft'
import { sendThreadDraft } from '@/features/thread-draft/send-thread-draft'
import { settleThreadDraftSend } from '@/features/thread-draft/thread-draft-send-outcome'
import { useThreadDraftOptions } from '@/features/thread-draft/use-thread-draft-options'
import '@/i18n/ja-overrides-catalog'

const NO_COMMAND_CAUSES = {
  working: false,
  prompt: false,
  background: false,
  sending: false,
  retry: false
} as const

const HEADING_SLOT = String.fromCharCode(0x2060)

function reasonText(draft: ThreadDraftState, t: Translate): string {
  if (draft.target.kind === 'unselected') {
    return t('overrides.threadDraft.reasonNone', 'Pick where to run it to send')
  }
  const name = draft.target.label
  switch (draft.reason) {
    case 'scope':
      return t('overrides.threadDraft.reasonScope', 'Starting in {{name}}, the filtered project', {
        name
      })
    case 'recent':
      return t(
        'overrides.threadDraft.reasonRecent',
        'Starting in the last chat’s project ({{name}})',
        { name }
      )
    case 'group':
    case 'picked':
    case 'none':
      return t('overrides.threadDraft.reasonPicked', 'Starting in {{name}}', { name })
  }
}

function runtimeEnvironmentOf(target: ThreadDraftWorkspaceTarget | null): string | null {
  const host = target ? parseExecutionHostId(target.hostId) : null
  return host?.kind === 'runtime' ? host.environmentId : null
}

function TargetPicker({ draft }: Readonly<{ draft: ThreadDraftState }>): React.JSX.Element {
  const t = useTranslate()
  const repos = useAppStore((s) => s.repos)
  const folderWorkspaces = useAppStore((s) => s.folderWorkspaces)
  const listedRepos = React.useMemo(() => withoutHiddenRepos(repos), [repos])
  const listedFolders = React.useMemo(
    () => folderWorkspaces.filter((folder) => !folder.isArchived),
    [folderWorkspaces]
  )
  const label =
    draft.target.kind === 'workspace'
      ? draft.target.label
      : t('overrides.threadDraft.pickTarget', 'Pick a project')
  const pick = (target: ThreadDraftWorkspaceTarget | null): void => {
    if (target) {
      changeThreadDraftTarget(target, 'picked')
    }
  }
  return (
    <DropdownMenu modal={false}>
      <DropdownMenuTrigger asChild>
        <button
          type="button"
          data-thread-draft-target=""
          className={cn(
            CONTROL_HEIGHT.md,
            FOCUS_RING_CLASS,
            'inline-flex max-w-full items-center gap-1.5 rounded-lg bg-surface-filled px-2 hover:bg-surface-hover'
          )}
        >
          <span className="truncate">{label}</span>
          <ChevronDown className="size-3.5 shrink-0 text-foreground-tertiary" />
        </button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="center" sideOffset={4} className="max-h-80 min-w-52">
        {listedRepos.map((repo) => (
          <DropdownMenuItem
            key={repo.id}
            onSelect={() => pick(projectDraftTarget(useAppStore.getState(), repo))}
          >
            <ProjectGlyph repo={repo} className="size-4" />
            <span className="truncate">{repo.displayName}</span>
          </DropdownMenuItem>
        ))}
        {listedFolders.length > 0 && listedRepos.length > 0 ? <DropdownMenuSeparator /> : null}
        {listedFolders.map((folder) => (
          <DropdownMenuItem
            key={folder.id}
            onSelect={() => pick(folderDraftTarget(useAppStore.getState(), folder.id))}
          >
            <Folder className="size-4 text-foreground-tertiary" />
            <span className="truncate">{folder.name}</span>
          </DropdownMenuItem>
        ))}
      </DropdownMenuContent>
    </DropdownMenu>
  )
}

function DraftHeading({ draft }: Readonly<{ draft: ThreadDraftState }>): React.JSX.Element {
  const t = useTranslate()
  const [before, after] = t('overrides.threadDraft.heading', 'What should we do in {{project}}?', {
    project: HEADING_SLOT
  }).split(HEADING_SLOT)
  return (
    <div className="flex min-h-0 flex-1 flex-col items-center justify-center gap-2 px-5">
      <h2 className="flex flex-wrap items-center justify-center gap-1.5 text-center text-xl leading-[26px] font-medium text-foreground">
        {before ? <span>{before}</span> : null}
        <TargetPicker draft={draft} />
        {after ? <span>{after}</span> : null}
      </h2>
      <p className="text-[11px] leading-[14px] text-foreground-tertiary">{reasonText(draft, t)}</p>
    </div>
  )
}

function sendBlockedReason(draft: ThreadDraftState, t: Translate): string | undefined {
  if (draft.target.kind === 'unselected') {
    return t('overrides.threadDraft.reasonNone', 'Pick where to run it to send')
  }
  return draft.selection
    ? undefined
    : t('overrides.threadDraft.agentPending', 'Checking which agent to use…')
}

function sendFromDraft(text: string, alternate: boolean): boolean {
  const state = readThreadDraft()
  if (!state?.selection) {
    return false
  }
  const draft: ThreadDraft = {
    id: state.id,
    target: state.target,
    selection: state.selection,
    options: state.options,
    input: { text }
  }
  if (!threadDraftSendable(draft)) {
    return false
  }
  const mode = alternate ? 'background' : 'foreground'
  return settleThreadDraftSend({
    mode,
    outcome: sendThreadDraft({ draft, mode, requestId: createNonSecureContextUuid() }),
    closeDraft: closeThreadDraft,
    renewDraft: () => renewThreadDraft(state.id)
  })
}

function ThreadDraftPane({ draft }: Readonly<{ draft: ThreadDraftState }>): React.JSX.Element {
  const t = useTranslate()
  const appearanceStyle = useNativeChatStoreAppearanceStyle()
  const composerRef = React.useRef<NativeChatComposerHandle>(null)
  const { composerError, reportComposerError } = useNativeChatComposerError(NO_COMMAND_CAUSES)
  const options = useThreadDraftOptions(draft)
  const target = draft.target.kind === 'workspace' ? draft.target : null
  const blocked = sendBlockedReason(draft, t)
  const scopeKey = threadDraftScopeKey(draft.target)
  const transport = React.useMemo(
    (): NativeChatStructuredComposerTransport => ({
      capturePresentation: () => () => true,
      dispatchCommand: async () => ({ handled: false, accepted: false, error: null }),
      send: (text, attachments, request) =>
        attachments.length === 0 && sendFromDraft(text, request?.alternate === true),
      ...(blocked ? { sendBlockedReason: blocked } : {}),
      optionsSurface: options.surface,
      optionSnapshot: options.snapshot,
      ...(target ? { worktreeId: target.workspaceId } : {}),
      acceptsImages: false,
      onError: reportComposerError,
      runtime: target && !isLocalExecutionHost(target.hostId) ? 'remote' : 'local',
      sessionId: THREAD_DRAFT_SCOPE_KEY,
      runtimeEnvironmentId: runtimeEnvironmentOf(target)
    }),
    [blocked, options.snapshot, options.surface, reportComposerError, target]
  )
  const notices = React.useMemo(
    (): NativeChatComposerNotice[] =>
      composerError ? [{ key: 'composer-error', kind: 'error', ...composerError }] : [],
    [composerError]
  )
  React.useEffect(() => {
    const frame = requestAnimationFrame(() => composerRef.current?.focus())
    return () => cancelAnimationFrame(frame)
  }, [draft.focusRequest])
  return (
    <div
      data-thread-draft=""
      data-native-chat-root="true"
      className={cn(
        NATIVE_CHAT_APPEARANCE_ROOT_CLASS,
        'absolute inset-0 z-10 flex min-h-0 flex-col bg-chat-canvas'
      )}
      style={appearanceStyle}
      data-native-chat-scheme={appearanceStyle.colorScheme}
    >
      <DraftHeading draft={draft} />
      <NativeChatComposer
        ref={composerRef}
        terminalTabId={`${scopeKey}:tab`}
        paneKey={`${scopeKey}:composer`}
        draftScopeKey={scopeKey}
        targetPtyId={null}
        agent={draft.agent ?? 'claude'}
        structuredTransport={transport}
        notices={notices}
      />
    </div>
  )
}

export function ThreadDraftSurface(): React.JSX.Element | null {
  const draft = useThreadDraft()
  return draft ? <ThreadDraftPane draft={draft} /> : null
}
