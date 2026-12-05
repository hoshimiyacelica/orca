import { useCallback, useLayoutEffect, useState } from 'react'
import { createPortal } from 'react-dom'

export function RelocatableTerminalMount({
  tabId,
  target,
  homeClassName,
  children
}: {
  tabId: string
  target: HTMLElement | null
  homeClassName: string
  children: React.ReactNode
}): React.JSX.Element {
  const [host] = useState(() => {
    const element = document.createElement('div')
    element.className = 'absolute inset-0 min-h-0 min-w-0'
    element.dataset.terminalOverlayTabId = tabId
    return element
  })
  const placeHost = useCallback(
    (home: HTMLDivElement | null) => {
      const parent = target ?? home
      if (home && parent && host.parentElement !== parent) {
        parent.appendChild(host)
      }
    },
    [host, target]
  )
  useLayoutEffect(() => () => host.remove(), [host])
  return (
    <>
      <div ref={placeHost} className={homeClassName} />
      {createPortal(children, host)}
    </>
  )
}
