import React from 'react'

type EdgeFadeStyle = React.CSSProperties & Record<'--fade-top' | '--fade-bottom', string>

const FADE_MASK =
  'linear-gradient(to bottom, transparent, black var(--fade-top), black calc(100% - var(--fade-bottom)), transparent)'

type FadeDepths = Readonly<{ top: number; bottom: number }>

function depthsOf(element: HTMLElement, depth: number): FadeDepths {
  const hiddenBelow = element.scrollHeight - element.clientHeight - element.scrollTop
  return {
    top: Math.max(0, Math.min(element.scrollTop, depth)),
    bottom: Math.max(0, Math.min(hiddenBelow, depth))
  }
}

export function useListEdgeFade(
  ref: React.RefObject<HTMLElement | null>,
  depth: number
): EdgeFadeStyle {
  const [depths, setDepths] = React.useState<FadeDepths>({ top: 0, bottom: 0 })
  React.useEffect(() => {
    const element = ref.current
    if (!element) {
      return undefined
    }
    const measure = (): void => {
      const next = depthsOf(element, depth)
      setDepths((previous) =>
        previous.top === next.top && previous.bottom === next.bottom ? previous : next
      )
    }
    const observer = new ResizeObserver(measure)
    observer.observe(element)
    const content = element.firstElementChild
    if (content) {
      observer.observe(content)
    }
    element.addEventListener('scroll', measure, { passive: true })
    measure()
    return () => {
      observer.disconnect()
      element.removeEventListener('scroll', measure)
    }
  }, [ref, depth])
  return {
    '--fade-top': `${depths.top}px`,
    '--fade-bottom': `${depths.bottom}px`,
    maskImage: FADE_MASK,
    WebkitMaskImage: FADE_MASK
  }
}
