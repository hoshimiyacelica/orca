import React from 'react'
import { RightSidebarTopActivityBar as UpstreamRightSidebarTopActivityBar } from '@upstream/components/right-sidebar/activity-bar/right-sidebar-top-activity-bar'

export function RightSidebarTopActivityBar(
  props: React.ComponentProps<typeof UpstreamRightSidebarTopActivityBar>
): React.JSX.Element {
  return (
    <UpstreamRightSidebarTopActivityBar
      {...props}
      hasDesktopWindowChrome={false}
      closeButton={null}
    />
  )
}
