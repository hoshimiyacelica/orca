import React from 'react'
import { useTranslation } from 'react-i18next'
import { useAppStore } from '@/store'
import { useBots, useBotsEnabled } from '@/lib/bot-catalog'
import { useTranslate } from '@/i18n/use-translate'
import { clearSidebarFiltersKeepingActiveRow } from '@/components/sidebar/worktree-list/controls/sleeping-workspaces-visibility'
import {
  activeHideFilterIds,
  SIDEBAR_HIDE_FILTERS
} from '@/components/sidebar-chats/sidebar-hide-filters'
import '@/i18n/ja-overrides-catalog'

export const SidebarHiddenWorkspacesNotice = React.memo(
  function SidebarHiddenWorkspacesNotice(): React.JSX.Element | null {
    const t = useTranslate()
    const { i18n } = useTranslation()
    const activeKey = useAppStore(activeHideFilterIds)
    const hasBots = useBots(useBotsEnabled()).length > 0
    const shown = SIDEBAR_HIDE_FILTERS.filter(
      (filter) => activeKey.split(',').includes(filter.id) && (filter.id !== 'bot' || hasBots)
    )
    if (shown.length === 0) {
      return null
    }
    const kinds = new Intl.ListFormat(i18n.resolvedLanguage ?? i18n.language, {
      type: 'conjunction',
      style: 'narrow'
    }).format(shown.map((filter) => t(filter.noticeKey, filter.notice)))
    return (
      <div
        data-sidebar-hidden-notice=""
        className="flex items-baseline gap-1.5 px-2 pb-1.5 text-[11px] leading-[14px] text-foreground-tertiary"
      >
        <span className="min-w-0 flex-1">
          {t('overrides.sidebarChats.hiddenNotice', 'Hiding {{kinds}} workspaces', { kinds })}
        </span>
        <button
          type="button"
          className="shrink-0 text-muted-foreground hover:text-foreground hover:underline"
          onClick={clearSidebarFiltersKeepingActiveRow}
        >
          {t('overrides.sidebarChats.showAll', 'Show all')}
        </button>
      </div>
    )
  }
)
