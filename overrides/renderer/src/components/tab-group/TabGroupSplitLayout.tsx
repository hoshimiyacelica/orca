import type { TabGroupLayoutNode } from '@shared/workspace-layout/tab-groups/tab-types'
import { selectWorktreeCenterMode } from '@/app-shell/shell-center-mode'
import { useAppStore } from '@/store/index'
import { TabGroupSplitNodeTree } from '@upstream/components/tab-group/TabGroupSplitNodeTree'
import { WorkspaceTabDragLayer } from '@upstream/components/tab-group/WorkspaceTabDragLayer'
import { BotHomeChat } from '@/components/bots/BotHomeChat'
import { TeammateViewingRow } from '@/components/bots/people/TeammateViewingRow'
import { isPersonWorkspaceKey } from '@shared/workspace/identity/person-workspace-key'

export default function TabGroupSplitLayout({
  layout,
  worktreeId,
  focusedGroupId,
  isWorktreeActive
}: {
  layout: TabGroupLayoutNode
  worktreeId: string
  focusedGroupId?: string
  isWorktreeActive: boolean
}): React.JSX.Element {
  const centerMode = useAppStore((s) => selectWorktreeCenterMode(s, worktreeId))
  return (
    <WorkspaceTabDragLayer worktreeId={worktreeId} enabled={isWorktreeActive}>
      {({ isTabDragActive, hoveredTabInsertion, setDragRootNode }) => (
        <div ref={setDragRootNode} className="flex flex-col flex-1 min-w-0 min-h-0 overflow-hidden">
          {isPersonWorkspaceKey(worktreeId) && isWorktreeActive ? (
            <TeammateViewingRow view={worktreeId} />
          ) : null}
          <div className="flex flex-1 min-w-0 min-h-0 overflow-hidden">
            <TabGroupSplitNodeTree
              layout={layout}
              worktreeId={worktreeId}
              focusedGroupId={focusedGroupId}
              isWorktreeActive={isWorktreeActive}
              isTabDragActive={isTabDragActive}
              hoveredTabInsertion={hoveredTabInsertion}
              tabStrip={centerMode === 'chat' ? 'external' : 'attached'}
            />
          </div>
          {isWorktreeActive && !isPersonWorkspaceKey(worktreeId) ? (
            <BotHomeChat workspaceId={worktreeId} />
          ) : null}
        </div>
      )}
    </WorkspaceTabDragLayer>
  )
}
