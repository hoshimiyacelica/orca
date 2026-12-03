import React from 'react'
import type { StatusBar as UpstreamStatusBar } from '@upstream/components/status-bar/StatusBar'
import { useAppStore } from '@/store'

function HiddenStatusBar(): null {
  const setStatusBarVisible = useAppStore((s) => s.setStatusBarVisible)
  React.useEffect(() => {
    setStatusBarVisible(false)
  }, [setStatusBarVisible])
  return null
}

export const StatusBar: typeof UpstreamStatusBar = React.memo(HiddenStatusBar)
