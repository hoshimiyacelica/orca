import { useCallback, useEffect, useState } from 'react'

export function useTextClipped(): readonly [(node: HTMLElement | null) => void, boolean] {
  const [node, setNode] = useState<HTMLElement | null>(null)
  const [clipped, setClipped] = useState(false)
  useEffect(() => {
    if (!node) {
      return undefined
    }
    const measure = (): void => setClipped(node.scrollWidth > node.clientWidth + 0.5)
    const observer = new ResizeObserver(measure)
    observer.observe(node)
    measure()
    return () => observer.disconnect()
  }, [node, node?.textContent])
  const attach = useCallback((element: HTMLElement | null) => setNode(element), [])
  return [attach, clipped]
}
