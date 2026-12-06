import type React from 'react'
import { CommandItem } from '@/components/ui/command'
import { CONTROL_HEIGHT } from '@/components/ui/flat-surface-classes'
import type {
  QuickActionPaletteItem,
  SettingsPaletteItem
} from '@/components/worktree-jump/worktree-jump-palette-model'
import type { WorktreeJumpPaletteController } from '@/components/worktree-jump/use-worktree-jump-palette-controller'

export { WorktreeJumpPaletteProjectRow } from '@upstream/components/worktree-jump/rows/worktree-jump-palette-project-action-rows'

export function WorktreeJumpPaletteActionRow({
  entry,
  renderKey,
  controller
}: {
  entry: SettingsPaletteItem | QuickActionPaletteItem
  renderKey: string
  controller: WorktreeJumpPaletteController
}): React.JSX.Element {
  const result = entry.result
  const Icon = result.icon
  return (
    <CommandItem
      value={renderKey}
      disabled={entry.type === 'quick-action' && entry.result.disabled}
      onSelect={() => controller.handleSelectItem(entry)}
      shape="palette-row"
      className={`${CONTROL_HEIGHT.md} gap-2.5 rounded-md py-0`}
    >
      <Icon className="size-4 text-muted-foreground" aria-hidden="true" />
      <span className="min-w-0 shrink truncate text-[13px] leading-[18px] text-foreground">
        {result.title}
      </span>
      {result.description ? (
        <span className="min-w-0 flex-1 truncate text-[12px] leading-4 text-foreground-tertiary">
          {result.description}
        </span>
      ) : null}
    </CommandItem>
  )
}
