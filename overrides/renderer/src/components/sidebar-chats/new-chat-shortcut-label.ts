import { getEffectiveKeybindingsForAction } from '@shared/keybindings/effective'
import { formatKeybindingList } from '@shared/keybindings/formatting'
import { parseKeybinding } from '@shared/keybindings/parser'
import type { KeybindingOverrides } from '@shared/keybindings/types'
import { getShortcutPlatform } from '@/lib/keyboard/shortcut-platform'
import { localizeUnassignedDisplay } from '@/i18n/unassigned-label'

export function formatNewChatShortcutLabel(overrides?: KeybindingOverrides): string {
  const platform = getShortcutPlatform()
  const binding = getEffectiveKeybindingsForAction('workspace.create', platform, overrides).find(
    (candidate) => parseKeybinding(candidate)?.shift === false
  )
  return localizeUnassignedDisplay(
    binding ? formatKeybindingList([binding], platform) : 'Unassigned'
  )
}
