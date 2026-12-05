import { useMemo, useState } from 'react'
import { useMeasuredWidth } from '@/components/right-sidebar/layout/right-sidebar-measured-width'
import { useWindowWidth } from '@/components/right-sidebar/layout/use-window-width'
import { cn } from '@/lib/class-names'
import { FLOATING_SURFACE_CLASS } from '@/components/ui/flat-surface-classes'
import {
  placeThreadDock,
  THREAD_DOCK_OVERLAY_BELOW_PX,
  ThreadDockProvider,
  type ThreadDockContextValue
} from '@/features/thread-workspace/thread-dock-layout'

export function ThreadWorkspaceRow({
  paneKey,
  dockOpen,
  dock,
  children
}: {
  paneKey: string | null
  dockOpen: boolean
  dock: React.ReactNode
  children: React.ReactNode
}): React.JSX.Element {
  const [rowWidth, setRowWidth] = useState<number | null>(null)
  const measureRow = useMeasuredWidth(setRowWidth)
  const windowWidth = useWindowWidth() ?? THREAD_DOCK_OVERLAY_BELOW_PX
  const context = useMemo<ThreadDockContextValue | null>(
    () =>
      paneKey === null
        ? null
        : {
            paneKey,
            placement: placeThreadDock({ windowWidth, rowWidth: rowWidth ?? windowWidth })
          },
    [paneKey, rowWidth, windowWidth]
  )
  const overlay = dockOpen && context?.placement.kind === 'overlay'
  return (
    <div
      ref={measureRow}
      data-shell-thread-row=""
      className="relative flex min-h-0 min-w-0 flex-1 flex-row"
    >
      {children}
      {dock === null ? null : (
        <div
          data-shell-right-card=""
          data-thread-right-pane={context && dockOpen ? '' : undefined}
          data-thread-dock-placement={context === null ? undefined : context.placement.kind}
          className={cn(
            'flex min-h-0 shrink-0 rounded-[12px]',
            paneKey === null && 'overflow-hidden',
            overlay
              ? cn('absolute inset-y-0 right-0 z-30', FLOATING_SURFACE_CLASS)
              : dockOpen && 'ml-3'
          )}
        >
          <ThreadDockProvider value={context}>{dock}</ThreadDockProvider>
        </div>
      )}
    </div>
  )
}
