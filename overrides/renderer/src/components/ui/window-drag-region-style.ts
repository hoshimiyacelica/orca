import type * as React from 'react'

type NoDragStyle = React.CSSProperties & { WebkitAppRegion: 'no-drag' }

export function withNoDragRegion(style: React.CSSProperties | undefined): NoDragStyle {
  return { ...style, WebkitAppRegion: 'no-drag' }
}
