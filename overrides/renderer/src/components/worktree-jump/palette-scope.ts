import type { CmdJActionResult, CmdJSettingsResult } from '@/components/cmd-j/palette-results'
import type {
  PaletteListEntry,
  QuickActionPaletteItem,
  SettingsPaletteItem
} from '@/components/worktree-jump/worktree-jump-palette-model'

export const PALETTE_SCOPES = ['all', 'chats', 'commands', 'settings', 'workspaces'] as const

export type PaletteScope = (typeof PALETTE_SCOPES)[number]

type ItemScope = Exclude<PaletteScope, 'all'>

type ScopedEntry = Exclude<PaletteListEntry, { type: 'section-header' } | { type: 'hint' }>

type SelectableEntry = Exclude<PaletteListEntry, { type: 'section-header' }>

export type LocalPaletteSelection = Readonly<{ renderKey: string; upstreamAnchor: string }>

const EMPTY_QUERY_RENDER_KEY_PREFIX = 'palette-empty-query:'

export type RenderedPaletteEntry = Readonly<{ entry: PaletteListEntry; renderKey: string }>

export type PaletteEnterAction = 'open' | 'run'

export function paletteItemScope(entry: ScopedEntry): ItemScope {
  switch (entry.type) {
    case 'workspace-tab':
      return entry.result.contentType === 'agent-session' || entry.result.occupantAgent !== null
        ? 'chats'
        : 'workspaces'
    case 'quick-action':
    case 'project-target':
    case 'bot-scope-action':
      return 'commands'
    case 'settings':
      return 'settings'
    case 'worktree':
    case 'browser-page':
    case 'simulator-tab':
    case 'task':
    case 'extra':
    case 'create-worktree':
      return 'workspaces'
  }
}

function isSelectable(entry: PaletteListEntry): entry is SelectableEntry {
  return entry.type !== 'section-header'
}

function isScoped(entry: PaletteListEntry): entry is ScopedEntry {
  return isSelectable(entry) && entry.type !== 'hint'
}

export function filterPaletteEntriesByScope(
  entries: readonly RenderedPaletteEntry[],
  scope: PaletteScope
): RenderedPaletteEntry[] {
  if (scope === 'all') {
    return [...entries]
  }
  const visible: RenderedPaletteEntry[] = []
  let pendingHeader: RenderedPaletteEntry | null = null
  let previousItemInScope = false
  for (const rendered of entries) {
    const { entry } = rendered
    if (entry.type === 'section-header') {
      pendingHeader = rendered
      previousItemInScope = false
    } else if (entry.type === 'hint') {
      if (previousItemInScope) {
        visible.push(rendered)
      }
    } else {
      previousItemInScope = paletteItemScope(entry) === scope
      if (previousItemInScope) {
        if (pendingHeader && entry.type !== 'create-worktree') {
          visible.push(pendingHeader)
          pendingHeader = null
        }
        visible.push(rendered)
      }
    }
  }
  return visible
}

export function countPaletteScopes(
  entries: readonly RenderedPaletteEntry[]
): Record<PaletteScope, number> {
  const counts: Record<PaletteScope, number> = {
    all: 0,
    chats: 0,
    commands: 0,
    settings: 0,
    workspaces: 0
  }
  for (const { entry } of entries) {
    if (isScoped(entry)) {
      counts.all += 1
      counts[paletteItemScope(entry)] += 1
    }
  }
  return counts
}

export function nextPaletteScope(scope: PaletteScope, step: 1 | -1): PaletteScope {
  const index = PALETTE_SCOPES.indexOf(scope)
  return PALETTE_SCOPES[(index + step + PALETTE_SCOPES.length) % PALETTE_SCOPES.length]
}

export function paletteEnterAction(entry: PaletteListEntry | undefined): PaletteEnterAction | null {
  if (!entry || !isScoped(entry)) {
    return null
  }
  switch (entry.type) {
    case 'quick-action':
    case 'project-target':
    case 'bot-scope-action':
    case 'create-worktree':
      return 'run'
    case 'workspace-tab':
    case 'settings':
    case 'worktree':
    case 'browser-page':
    case 'simulator-tab':
    case 'task':
    case 'extra':
      return 'open'
  }
}

export function selectedPaletteRenderKey(
  visible: readonly RenderedPaletteEntry[],
  selected: string
): string {
  if (visible.some(({ entry, renderKey }) => renderKey === selected && isSelectable(entry))) {
    return selected
  }
  return (
    visible.find(({ entry }) => isSelectable(entry) && entry.type !== 'create-worktree')
      ?.renderKey ?? ''
  )
}

export function isEmptyQueryRenderKey(renderKey: string): boolean {
  return renderKey.startsWith(EMPTY_QUERY_RENDER_KEY_PREFIX)
}

export function localPaletteSelectionFor(
  nextRenderKey: string,
  upstreamSelected: string
): LocalPaletteSelection | null {
  return isEmptyQueryRenderKey(nextRenderKey)
    ? { renderKey: nextRenderKey, upstreamAnchor: upstreamSelected }
    : null
}

export function activePaletteRenderKey(
  visible: readonly RenderedPaletteEntry[],
  upstreamSelected: string,
  local: LocalPaletteSelection | null
): string {
  if (
    local &&
    local.upstreamAnchor === upstreamSelected &&
    visible.some(({ entry, renderKey }) => renderKey === local.renderKey && isSelectable(entry))
  ) {
    return local.renderKey
  }
  return selectedPaletteRenderKey(visible, upstreamSelected)
}

export function paletteScopeAfterVisibilityChange(
  wasVisible: boolean,
  visible: boolean,
  scope: PaletteScope
): PaletteScope {
  return visible && !wasVisible ? 'all' : scope
}

export function paletteScopeHidesOpenTabs(scope: PaletteScope): boolean {
  return scope === 'commands' || scope === 'settings'
}

export function emptyQueryCommandEntries({
  actions,
  settings,
  commandsLabel,
  settingsLabel
}: {
  actions: readonly CmdJActionResult[]
  settings: readonly CmdJSettingsResult[]
  commandsLabel: string
  settingsLabel: string
}): RenderedPaletteEntry[] {
  const actionItems = actions.map((result): QuickActionPaletteItem => ({
    id: `quick-action:${result.id}`,
    type: 'quick-action',
    result: { ...result, qualityClass: 'exact-intent' }
  }))
  const settingsItems = settings
    .filter((result) => result.targetSectionId === undefined)
    .map((result): SettingsPaletteItem => ({
      id: result.id,
      type: 'settings',
      result: { ...result, qualityClass: 'exact-intent' }
    }))
  const section = (
    id: string,
    label: string,
    items: readonly (QuickActionPaletteItem | SettingsPaletteItem)[]
  ): PaletteListEntry[] =>
    items.length === 0 ? [] : [{ id, type: 'section-header', label }, ...items]
  return [
    ...section('__palette_commands__', commandsLabel, actionItems),
    ...section('__palette_settings__', settingsLabel, settingsItems)
  ].map((entry) => ({ entry, renderKey: `${EMPTY_QUERY_RENDER_KEY_PREFIX}${entry.id}` }))
}
