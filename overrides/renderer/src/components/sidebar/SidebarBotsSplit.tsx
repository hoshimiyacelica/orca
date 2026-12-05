import React from 'react'
import type {
  SidebarBotsSplit as UpstreamSidebarBotsSplit,
  SidebarProjectsListSlot as UpstreamSidebarProjectsListSlot
} from '@upstream/components/sidebar/SidebarBotsSplit'
import { lazyWithRetry } from '@/app-shell/startup/lazy-with-retry'
import { cn } from '@/lib/class-names'
import { useSidebarBotsMode } from '@/components/sidebar-chats/sidebar-bots-mode'

export {
  measureSidebarBotsMaxHeight,
  holdSidebarBotsHeightForSearch
} from '@upstream/components/sidebar/SidebarBotsSplit'

const SidebarBotsSection = lazyWithRetry(() =>
  import('@/components/bots/SidebarBotsSection').then((module) => ({
    default: module.SidebarBotsSection
  }))
)

const keepSidebarOnBotOpen = (): void => {}

export const SidebarBotsSplit: typeof UpstreamSidebarBotsSplit = () => <div hidden />

export const SidebarProjectsListSlot: typeof UpstreamSidebarProjectsListSlot = ({ children }) => {
  const bots = useSidebarBotsMode()
  return (
    <>
      {bots.shown ? (
        <div data-sidebar-bots-list="" className="flex min-h-0 flex-1 flex-col overflow-y-auto">
          <React.Suspense fallback={null}>
            <SidebarBotsSection onOpenBot={keepSidebarOnBotOpen} />
          </React.Suspense>
        </div>
      ) : null}
      <div
        data-sidebar-projects-list=""
        className={cn('flex min-h-0 flex-1 flex-col', bots.shown && 'hidden')}
      >
        {children}
      </div>
    </>
  )
}
