import React from 'react'
import { useTranslation } from 'react-i18next'
import { useAppStore } from '@/store'
import { useTranslate } from '@/i18n/use-translate'
import {
  activeHideFilterIds,
  announcedHideFilters,
  showHiddenWorkspaces
} from '@/components/sidebar-chats/sidebar-hide-filters'
import '@/i18n/ja-overrides-catalog'

export const SidebarHiddenWorkspacesNotice = React.memo(
  function SidebarHiddenWorkspacesNotice(): React.JSX.Element | null {
    const t = useTranslate()
    const { i18n } = useTranslation()
    const activeKey = useAppStore(activeHideFilterIds)
    const shown = React.useMemo(() => announcedHideFilters(activeKey), [activeKey])
    if (shown.length === 0) {
      return null
    }
    const kinds = new Intl.ListFormat(i18n.resolvedLanguage ?? i18n.language, {
      type: 'conjunction',
      style: 'narrow'
    }).format(
      shown.flatMap((filter) => (filter.notice ? [t(filter.notice.key, filter.notice.text)] : []))
    )
    const message = t('overrides.sidebarChats.hiddenNotice', 'Hiding {{kinds}} workspaces', {
      kinds
    })
    return (
      <div
        data-sidebar-hidden-notice=""
        className="flex items-baseline gap-1.5 px-2 pb-1.5 text-[11px] leading-[14px] text-foreground-tertiary"
      >
        <span title={message} className="min-w-0 flex-1 truncate">
          {message}
        </span>
        <button
          type="button"
          className="shrink-0 text-muted-foreground hover:text-foreground hover:underline"
          onClick={() => showHiddenWorkspaces(shown)}
        >
          {t('overrides.sidebarChats.showAll', 'Show all')}
        </button>
      </div>
    )
  }
)
