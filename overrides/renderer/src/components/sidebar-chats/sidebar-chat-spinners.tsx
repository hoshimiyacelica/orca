import React from 'react'
import { useTranslate } from '@/i18n/use-translate'
import '@/i18n/ja-overrides-catalog'

const WAVE_CELL = 3
const WAVE_GAP = 1
const WAVE_COLUMNS = 3
const WAVE_DIAGONAL_DELAY = 2
const WAVE_OPACITY_THIRDS = [0, 1, 2, 3, 3, 3, 3, 3, 3, 3, 3, 3, 2, 1, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0]

function buildWaveFrameStrip(): string {
  const frames = WAVE_OPACITY_THIRDS.length
  const frameSize = WAVE_COLUMNS * WAVE_CELL + (WAVE_COLUMNS - 1) * WAVE_GAP
  const step = WAVE_CELL + WAVE_GAP
  const rects: string[] = []
  for (let frame = 0; frame < frames; frame += 1) {
    for (let row = 0; row < WAVE_COLUMNS; row += 1) {
      for (let column = 0; column < WAVE_COLUMNS; column += 1) {
        const delay = (row + column) * WAVE_DIAGONAL_DELAY
        const thirds = WAVE_OPACITY_THIRDS[(frame - delay + frames) % frames] ?? 0
        if (thirds > 0) {
          rects.push(
            `<rect x="${frame * frameSize + column * step}" y="${row * step}" width="${WAVE_CELL}" height="${WAVE_CELL}" rx="0.5" fill-opacity="${(thirds / 3).toFixed(4)}"/>`
          )
        }
      }
    }
  }
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${frameSize * frames}" height="${frameSize}">${rects.join('')}</svg>`
  return `url("data:image/svg+xml,${encodeURIComponent(svg)}")`
}

const WAVE_STRIP_STYLE: React.CSSProperties & Record<'--ob-wave-strip', string> = {
  '--ob-wave-strip': buildWaveFrameStrip()
}

export function WaveSpinner(): React.JSX.Element {
  return (
    <span aria-hidden className="ob-wave" style={WAVE_STRIP_STYLE}>
      <i />
    </span>
  )
}

export function BrailleSpinner(): React.JSX.Element {
  const t = useTranslate()
  return (
    <span
      role="img"
      aria-label={t('overrides.sidebarChats.running', 'Running')}
      className="ob-braille"
    />
  )
}
