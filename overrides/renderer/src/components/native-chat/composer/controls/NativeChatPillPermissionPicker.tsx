import type {
  SessionOptionDescriptor,
  SessionOptionsSurface
} from '@shared/native-chat/input/native-chat-session-options'
import {
  AGENT_CHAT_PERMISSION_MODE_OPTION_ID,
  isAgentChatPermissionMode
} from '@shared/agent-launch/permissions/agent-chat-permission-mode'
import { NativeChatPermissionModePicker } from '@/components/native-chat/session/options/controls/NativeChatPermissionModePicker'
import { runSessionOptionSurfaceCall } from '@/components/native-chat/session/options/controls/native-chat-session-option-surface-call'
import { COMPOSER_PILL_CHIP_SCOPE_CLASSES } from '@/components/native-chat/composer/controls/composer-pill-chip'

const PILL_PERMISSION_CLASSES = `inline-flex min-w-0 ${COMPOSER_PILL_CHIP_SCOPE_CLASSES} @max-[480px]/composer-pill:[&_[data-composer-label]]:hidden @max-[480px]/composer-pill:[&_.lucide-chevron-down]:hidden pointer-coarse:[&>button]:min-h-11 pointer-coarse:[&>button]:min-w-11`

function ignorePendingMark(): void {}

export function NativeChatPillPermissionPicker({
  surface,
  snapshot,
  agent
}: {
  surface: SessionOptionsSurface | null
  snapshot: readonly SessionOptionDescriptor[]
  agent?: string
}): React.JSX.Element | null {
  const descriptor = snapshot.find((entry) => entry.id === AGENT_CHAT_PERMISSION_MODE_OPTION_ID)
  if (!surface || !descriptor || descriptor.kind.type !== 'select') {
    return null
  }
  const modes = descriptor.kind.choices
    .map((choice) => choice.value)
    .filter(isAgentChatPermissionMode)
  if (modes.length === 0) {
    return null
  }
  return (
    <span className={PILL_PERMISSION_CLASSES}>
      <NativeChatPermissionModePicker
        current={descriptor.kind.currentValue}
        reported={descriptor.kind.reportedValue}
        appearance="compact"
        modes={modes}
        activeValue={descriptor.valueSource === 'dispatched' ? descriptor.activeValue : undefined}
        agent={agent ?? descriptor.kind.settingsAgent ?? null}
        disabled={!descriptor.settable}
        onSelect={(mode) => {
          runSessionOptionSurfaceCall(mode, ignorePendingMark, () =>
            surface.setOption(AGENT_CHAT_PERMISSION_MODE_OPTION_ID, mode)
          )
        }}
      />
    </span>
  )
}
