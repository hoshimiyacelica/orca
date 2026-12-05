import React, { useState } from 'react'
import { SortableContext, verticalListSortingStrategy } from '@dnd-kit/sortable'
import type { ActivityBarPosition, ActiveRightSidebarTab } from '@shared/ui-chrome/ui-chrome-types'
import {
  TopActivityOverflowMenu,
  type ActivityBarItem
} from '@/components/right-sidebar/activity-bar/activity-bar-buttons'
import { SortableActivityButton } from '@/components/right-sidebar/activity-bar/sortable-activity-button'
import { ActivityBarPositionMenuHost } from '@/components/right-sidebar/activity-bar/lazy-activity-bar-position-menu'
import { useActivityBarContextPlugin } from '@/components/right-sidebar/activity-bar/use-activity-bar-context-plugin'
import { ContextMenu, ContextMenuTrigger } from '@/components/ui/context-menu'
import { TooltipProvider } from '@/components/ui/tooltip'

export function RightSidebarSideActivityBar({
  visibleItems,
  effectiveTab,
  onSelectTab,
  checksStatus,
  hiddenActiveItem,
  arrangementItems,
  onChangeActivityBarPosition,
  isBotPage
}: {
  visibleItems: ActivityBarItem[]
  arrangementItems: ActivityBarItem[]
  effectiveTab: ActiveRightSidebarTab
  onSelectTab: (tab: ActiveRightSidebarTab, fromKeyboard: boolean) => void
  checksStatus: React.ComponentProps<typeof TopActivityOverflowMenu>['checksStatus']
  hiddenActiveItem: ActivityBarItem | undefined
  onChangeActivityBarPosition: (position: ActivityBarPosition) => void
  isBotPage: boolean
}): React.JSX.Element {
  const contextPlugin = useActivityBarContextPlugin()
  const [contextMenuOpen, setContextMenuOpen] = useState(false)
  return (
    <ContextMenu onOpenChange={setContextMenuOpen}>
      <ContextMenuTrigger
        asChild
        onContextMenu={contextPlugin.onContextMenu}
        onPointerDown={contextPlugin.onPointerDown}
      >
        <div className="flex flex-col items-center w-10 min-w-[40px] bg-sidebar border-l border-border side-activity-bar-windows-inset">
          <TooltipProvider>
            <SortableContext
              items={visibleItems.map((item) => item.id)}
              strategy={verticalListSortingStrategy}
            >
              {visibleItems.map((item) => (
                <SortableActivityButton
                  key={item.id}
                  item={item}
                  layout="side"
                  active={effectiveTab === item.id}
                  onClick={(fromKeyboard) => onSelectTab(item.id, fromKeyboard)}
                  statusIndicator={item.id === 'checks' ? checksStatus : null}
                />
              ))}
            </SortableContext>
            {hiddenActiveItem && (
              <TopActivityOverflowMenu
                items={[hiddenActiveItem]}
                activeTab={effectiveTab}
                onSelect={onSelectTab}
                checksStatus={checksStatus}
                arrangementItems={arrangementItems}
                activityBarPosition="side"
                onChangeActivityBarPosition={onChangeActivityBarPosition}
                isBotPage={isBotPage}
              />
            )}
          </TooltipProvider>
        </div>
      </ContextMenuTrigger>
      <ActivityBarPositionMenuHost
        open={contextMenuOpen}
        currentPosition="side"
        onChangePosition={onChangeActivityBarPosition}
        pluginKey={contextPlugin.pluginKey}
        itemId={contextPlugin.itemId}
        items={arrangementItems}
        isBotPage={isBotPage}
      />
    </ContextMenu>
  )
}
