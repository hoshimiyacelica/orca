import React from 'react'
import type UpstreamSidebarToolbar from '@upstream/components/sidebar/chrome/SidebarToolbar'
import { useAppStore } from '@/store'
import { useTranslate } from '@/i18n/use-translate'
import { Button } from '@/components/ui/button'
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip'
import { ShortcutKeyCombo } from '@/components/ui/ShortcutKeyCombo'
import { useShortcutKeyDetails } from '@/lib/keyboard/useShortcutLabel'
import { UsageMeterChip } from '@/components/usage-meter/UsageMeterChip'
import { SettingsIcon } from '@/components/sidebar-chats/sidebar-chat-icons'
import '@/i18n/ja-overrides-catalog'

type SidebarToolbarProps = React.ComponentProps<typeof UpstreamSidebarToolbar>

const SidebarToolbar = React.memo(function SidebarToolbar(_props: SidebarToolbarProps) {
  const t = useTranslate()
  const openSettingsPage = useAppStore((s) => s.openSettingsPage)
  const activeView = useAppStore((s) => s.activeView)
  const settingsShortcut = useShortcutKeyDetails('app.settings')
  const settingsLabel = t('overrides.sidebarChats.settings', 'Settings')
  return (
    <div className="mt-auto shrink-0">
      <div className="flex flex-col items-start gap-0.5 border-t border-border px-2 pt-1 pb-2">
        <UsageMeterChip />
        <Tooltip>
          <TooltipTrigger asChild>
            <Button
              type="button"
              variant="ghost-muted"
              size="icon"
              aria-label={settingsLabel}
              className="ml-px rounded-[6px]"
              onClick={() => {
                if (activeView !== 'settings') {
                  openSettingsPage()
                }
              }}
            >
              <SettingsIcon className="size-4" />
            </Button>
          </TooltipTrigger>
          <TooltipContent side="top" sideOffset={4} className="flex items-center gap-1.5">
            {settingsLabel}
            {settingsShortcut.keys.length > 0 ? (
              <ShortcutKeyCombo
                keys={settingsShortcut.keys}
                doubleTap={settingsShortcut.doubleTap}
                className="gap-0.5"
                keyCapClassName="min-w-0 border-background/20 bg-background/10 px-1 py-0 text-[10px] text-background shadow-none"
                separatorClassName="text-[10px] text-background/70"
              />
            ) : null}
          </TooltipContent>
        </Tooltip>
      </div>
    </div>
  )
})

export default SidebarToolbar
