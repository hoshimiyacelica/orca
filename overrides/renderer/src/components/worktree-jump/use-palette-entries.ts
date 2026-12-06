import { useMemo } from 'react'
import { useTranslate } from '@/i18n/use-translate'
import { gitGraphSupport, gitGraphUpdateMessage } from '@/lib/source-control/graph/git-graph-tab'
import { recomputeOn } from '@/lib/recompute-on'
import type { CmdJActionResult } from '@/components/cmd-j/palette-results'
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
    buildQuickActionContext,
    activeView,
    activeWorktreeId,
    worktreesByRepo,
    repos,
    sshConnectionStates,
    activeGroupIdByWorktree,
    groupsByWorktree,
    unifiedTabsByWorktree,
    isLoading,
    settings,
    runtimeStatusByEnvironmentId
  } = controller
  const graphSupport = activeWorktreeId ? gitGraphSupport(activeWorktreeId) : null
  const activeRuntimeEnvironmentId = settings?.activeRuntimeEnvironmentId
  return useMemo(() => {
    const rendered = listEntries.map((entry, index) => ({
      entry,
      renderKey: listEntryRenderKeys[index] ?? entry.id
    }))
    if (!emptyQuery) {
      return rendered
    }
    const availableActions = recomputeOn(
      [
        activeView,
        activeWorktreeId,
        worktreesByRepo,
        repos,
        sshConnectionStates,
        activeGroupIdByWorktree,
        groupsByWorktree,
        unifiedTabsByWorktree,
        isLoading,
        activeRuntimeEnvironmentId,
        runtimeStatusByEnvironmentId
      ],
      (): CmdJActionResult[] => {
        const context = buildQuickActionContext()
        return actionResults
          .filter(
            (action) =>
              (action.id === 'git-graph' &&
                context.activeWorktree &&
                repos.find((repo) => repo.id === context.activeWorktree?.repoId)?.kind !==
                  'folder') ||
              action.isAvailable(context).available
          )
          .map((action) =>
            action.id === 'git-graph'
              ? {
                  ...action,
                  disabled: graphSupport !== true,
                  description:
                    graphSupport === false && activeWorktreeId
                      ? gitGraphUpdateMessage(activeWorktreeId)
                      : ''
                }
              : action
          )
      }
    )
    return [
      ...rendered,
      ...emptyQueryCommandEntries({
        actions: availableActions,
        settings: settingsResults,
        commandsLabel: t('overrides.palette.scope.commands', 'Commands'),
        settingsLabel: t('overrides.palette.scope.settings', 'Settings')
      })
    ]
  }, [
    actionResults,
    activeGroupIdByWorktree,
    activeRuntimeEnvironmentId,
    activeView,
    activeWorktreeId,
    buildQuickActionContext,
    emptyQuery,
    graphSupport,
    groupsByWorktree,
    isLoading,
    listEntries,
    listEntryRenderKeys,
    repos,
    runtimeStatusByEnvironmentId,
    settingsResults,
    sshConnectionStates,
    t,
    unifiedTabsByWorktree,
    worktreesByRepo
  ])
}
