import {
  paletteScopeHidesOpenTabs,
  type PaletteScope
} from '@/components/worktree-jump/palette-scope'

let activeScope: PaletteScope = 'all'

export function setPaletteActiveScope(scope: PaletteScope): void {
  activeScope = scope
}

export function paletteActiveScopeHidesOpenTabs(): boolean {
  return paletteScopeHidesOpenTabs(activeScope)
}
