import React from 'react'
import type UpstreamSidebarToolbar from '@upstream/components/sidebar/chrome/SidebarToolbar'
import { useAppStore } from '@/store'
import { useTranslate } from '@/i18n/use-translate'
import { UsageMeterChip } from '@/components/usage-meter/UsageMeterChip'
import { SettingsIcon } from '@/components/sidebar-chats/sidebar-chat-icons'
import '@/i18n/ja-overrides-catalog'

type SidebarToolbarProps = React.ComponentProps<typeof UpstreamSidebarToolbar>

const SidebarToolbar = React.memo(function SidebarToolbar(_props: SidebarToolbarProps) {
  const t = useTranslate()
  const openSettingsPage = useAppStore((s) => s.openSettingsPage)
  const activeView = useAppStore((s) => s.activeView)
  return (
    <div className="ob mt-auto shrink-0">
      <div className="foot">
        <UsageMeterChip />
        <button
          type="button"
          className="nrow"
          onClick={() => {
            if (activeView !== 'settings') {
              openSettingsPage()
            }
          }}
        >
          <span className="lead-ic">
            <SettingsIcon />
          </span>
          <span>{t('overrides.sidebarChats.settings', 'Settings')}</span>
        </button>
      </div>
    </div>
  )
})

export default SidebarToolbar
