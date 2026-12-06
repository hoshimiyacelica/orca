import { useMemo } from 'react'
import { useTranslate } from '@/i18n/use-translate'
import type { WorktreeJumpPaletteController } from '@/components/worktree-jump/use-worktree-jump-palette-controller'
import {
  emptyQueryCommandEntries,
  type RenderedPaletteEntry
} from '@/components/worktree-jump/palette-scope'
import '@/i18n/ja-overrides-catalog'

export function usePaletteEntries(
  controller: WorktreeJumpPaletteController
): RenderedPaletteEntry[] {
  const t = useTranslate()
  const emptyQuery =
    !controller.hasQuery && !controller.botScope.scoped && controller.taskSourceUrl === null
  const {
    listEntries,
    listEntryRenderKeys,
    actionResults,
    settingsResults,
    buildQuickActionContext
  } = controller
  return useMemo(() => {
    const rendered = listEntries.map((entry, index) => ({
      entry,
      renderKey: listEntryRenderKeys[index] ?? entry.id
    }))
    if (!emptyQuery) {
      return rendered
    }
    const context = buildQuickActionContext()
    return [
      ...rendered,
      ...emptyQueryCommandEntries({
        actions: actionResults.filter(
          (action) => !action.disabled && action.isAvailable(context).available
        ),
        settings: settingsResults,
        commandsLabel: t('overrides.palette.scope.commands', 'Commands'),
        settingsLabel: t('overrides.palette.scope.settings', 'Settings')
      })
    ]
  }, [
    actionResults,
    buildQuickActionContext,
    emptyQuery,
    listEntries,
    listEntryRenderKeys,
    settingsResults,
    t
  ])
}
