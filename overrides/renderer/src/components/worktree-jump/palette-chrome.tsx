import type React from 'react'
import { CornerDownLeft } from 'lucide-react'
import { ShortcutKeyCombo } from '@/components/ui/ShortcutKeyCombo'
import { CONTROL_HEIGHT } from '@/components/ui/flat-surface-classes'
import { useTranslate } from '@/i18n/use-translate'
import { cn } from '@/lib/class-names'
import {
  PALETTE_SCOPES,
  type PaletteEnterAction,
  type PaletteScope
} from '@/components/worktree-jump/palette-scope'
import '@/i18n/ja-overrides-catalog'

const SCOPE_LABELS: Record<PaletteScope, [string, string]> = {
  all: ['overrides.palette.scope.all', 'All'],
  chats: ['overrides.palette.scope.chats', 'Chats'],
  commands: ['overrides.palette.scope.commands', 'Commands'],
  settings: ['overrides.palette.scope.settings', 'Settings'],
  workspaces: ['overrides.palette.scope.workspaces', 'Workspaces']
}

function FooterKey({ children }: { children: React.ReactNode }): React.JSX.Element {
  return <kbd className="font-sans text-[11px] leading-[14px] text-foreground/70">{children}</kbd>
}

function FooterHint({
  keyLabel,
  children
}: {
  keyLabel: string
  children: React.ReactNode
}): React.JSX.Element {
  return (
    <span className="flex items-center gap-1.5">
      <FooterKey>{keyLabel}</FooterKey>
      {children}
    </span>
  )
}

export function PaletteScopeRow({
  scope,
  counts,
  onScopeChange
}: {
  scope: PaletteScope
  counts: Record<PaletteScope, number>
  onScopeChange: (scope: PaletteScope) => void
}): React.JSX.Element {
  const t = useTranslate()
  return (
    <div
      data-slot="palette-scopes"
      role="tablist"
      aria-label={t('overrides.palette.scopes', 'Search scope')}
      className="mt-1.5 flex items-center gap-1 border-t border-border px-3 pt-1.5"
    >
      {PALETTE_SCOPES.map((id) => {
        const [key, fallback] = SCOPE_LABELS[id]
        const selected = scope === id
        return (
          <button
            key={id}
            type="button"
            role="tab"
            tabIndex={-1}
            aria-selected={selected}
            data-palette-scope={id}
            onMouseDown={(event) => event.preventDefault()}
            onClick={() => onScopeChange(id)}
            className={cn(
              CONTROL_HEIGHT.sm,
              'inline-flex items-center gap-1.5 rounded-md px-2.5 text-[12px] text-muted-foreground hover:bg-surface-hover active:bg-surface-pressed',
              selected && 'bg-surface-selected text-foreground hover:bg-surface-selected'
            )}
          >
            {t(key, fallback)}
            <span className="text-[11px] tabular-nums text-foreground/42">{counts[id]}</span>
          </button>
        )
      })}
      <span className="ml-auto text-[11px] text-foreground/42">
        <FooterHint keyLabel="Tab">{t('overrides.palette.nextScope', 'Next scope')}</FooterHint>
      </span>
    </div>
  )
}

export function PaletteFooter({
  enterAction,
  taskCreateKeys,
  hasQuery,
  botHint
}: {
  enterAction: PaletteEnterAction | null
  taskCreateKeys: string[] | null
  hasQuery: boolean
  botHint: 'scoped' | 'available' | null
}): React.JSX.Element {
  const t = useTranslate()
  return (
    <div
      data-slot="palette-footer"
      className={cn(
        CONTROL_HEIGHT.lg,
        'flex items-center gap-3 border-t border-border px-4 text-[11px] leading-[14px] text-foreground/42'
      )}
    >
      <div className="flex min-w-0 items-center gap-1.5">
        {enterAction ? (
          <>
            <CornerDownLeft className="size-3 text-foreground/70" aria-hidden="true" />
            <span>
              {enterAction === 'run'
                ? t('overrides.palette.run', 'Run')
                : t('overrides.palette.open', 'Open')}
            </span>
          </>
        ) : null}
        {taskCreateKeys ? (
          <>
            <ShortcutKeyCombo keys={taskCreateKeys} />
            <span>{t('worktreeJumpPalette.taskCreate', 'Create workspace')}</span>
          </>
        ) : null}
      </div>
      <div className="ml-auto flex shrink-0 items-center gap-3">
        <FooterHint keyLabel="↑ ↓">{t('overrides.palette.move', 'Move')}</FooterHint>
        {botHint === 'scoped' ? (
          <FooterHint keyLabel="⌫">
            {t('bots.palette.showEverything', 'Show everything')}
          </FooterHint>
        ) : botHint === 'available' ? (
          <FooterHint keyLabel="@">{t('bots.palette.footerBots', 'Bots')}</FooterHint>
        ) : null}
        <FooterHint keyLabel="esc">
          {hasQuery ? t('overrides.palette.clear', 'Clear') : t('overrides.palette.close', 'Close')}
        </FooterHint>
      </div>
    </div>
  )
}
