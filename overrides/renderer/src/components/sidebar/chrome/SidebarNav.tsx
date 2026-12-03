import React from 'react'
import { Search } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { useAppStore } from '@/store/index'
import { useShortcutKeyComboDetails } from '@/lib/keyboard/useShortcutLabel'
import { ShortcutKeyCombo } from '@/components/ui/ShortcutKeyCombo'
import { SIDEBAR_NAV_DIMMED_ICON_CLASS_NAME } from '@/components/sidebar/chrome/sidebar-nav-controls'
import { useTranslate } from '@/i18n/use-translate'
import { useBotsEnabled } from '@/lib/bot-catalog'

export {
  shouldShowMobileButton,
  shouldShowAutomationsButton,
  shouldShowArtifactsButton,
  shouldShowSkillsButton,
  shouldShowAgentDashboardButton
} from '@upstream/components/sidebar/chrome/SidebarNav'

const SidebarNav = React.memo(function SidebarNav() {
  const t = useTranslate()
  const botsEnabled = useBotsEnabled()
  useTranslation()
  const worktreePaletteShortcutCombos = useShortcutKeyComboDetails('worktree.palette')
  const openModal = useAppStore((s) => s.openModal)

  return (
    <div className="flex flex-col px-2 pt-2 pb-1" data-contextual-tour-target="sidebar-navigation">
      <button
        type="button"
        onClick={() => openModal('worktree-palette')}
        aria-label={
          botsEnabled
            ? t('bots.palette.sidebarSearchLabel', 'Search bots, workspaces, and browser tabs')
            : t(
                'auto.components.sidebar.SidebarNav.0c3395fd32',
                'Search worktrees and browser tabs'
              )
        }
        className="group flex h-7 w-full items-center gap-2 rounded-md bg-worktree-sidebar-foreground/5 px-2 text-left text-[13px] font-medium tracking-tight text-worktree-sidebar-foreground/60 transition-colors hover:bg-worktree-sidebar-foreground/8"
      >
        <Search
          className={`size-4 shrink-0 ${SIDEBAR_NAV_DIMMED_ICON_CLASS_NAME}`}
          strokeWidth={1.75}
        />
        <span className="flex-1">
          {t('auto.components.sidebar.SidebarNav.80611a8b10', 'Search')}
        </span>
        <span className="pointer-events-none flex shrink-0 items-center gap-1">
          {worktreePaletteShortcutCombos.map((combo) => (
            <ShortcutKeyCombo
              key={combo.keys.join('-')}
              keys={combo.keys}
              doubleTap={combo.doubleTap}
              className="inline-flex gap-0.5"
              keyCapClassName="min-w-4 border-worktree-sidebar-border/80 bg-worktree-sidebar-foreground/8 px-1 py-px text-[9px] text-worktree-sidebar-foreground/55 shadow-none"
              separatorClassName="text-[9px] text-worktree-sidebar-foreground/45"
            />
          ))}
        </span>
      </button>
    </div>
  )
})

export default SidebarNav
