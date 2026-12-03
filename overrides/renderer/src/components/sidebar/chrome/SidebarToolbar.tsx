import React from 'react'
import UpstreamSidebarToolbar from '@upstream/components/sidebar/chrome/SidebarToolbar'
import { UsageMeterChip } from '@/components/usage-meter/UsageMeterChip'

type SidebarToolbarProps = React.ComponentProps<typeof UpstreamSidebarToolbar>

const SidebarToolbar = React.memo(function SidebarToolbar(props: SidebarToolbarProps) {
  return (
    <div className="mt-auto shrink-0">
      <UsageMeterChip />
      <UpstreamSidebarToolbar {...props} />
    </div>
  )
})

export default SidebarToolbar
