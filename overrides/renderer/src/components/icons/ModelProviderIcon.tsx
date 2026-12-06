import React from 'react'
import { OpenAIIcon } from '@/components/status-bar/accounts/provider-icons'
import { OpenCodeIcon, PiIcon } from '@/components/agent/icons/agent-icon-glyphs'
import { cn } from '@/lib/class-names'
import type { ModelVendorGlyphId } from '@/components/icons/model-vendor-glyph'

export {
  resolveModelVendorGlyph,
  resolveUsageProviderGlyph,
  type ModelVendorGlyphId
} from '@/components/icons/model-vendor-glyph'

type GlyphProps = Readonly<{ size: number }>

function GlyphFrame({ size, children }: GlyphProps & { children: React.ReactNode }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="currentColor"
      aria-hidden
      className="size-full"
    >
      {children}
    </svg>
  )
}

function GlyphStroke({ size, children }: GlyphProps & { children: React.ReactNode }) {
  return (
    <GlyphFrame size={size}>
      <g
        fill="none"
        stroke="currentColor"
        strokeWidth={2}
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        {children}
      </g>
    </GlyphFrame>
  )
}

const GLYPHS: Readonly<Record<ModelVendorGlyphId, (props: GlyphProps) => React.JSX.Element>> = {
  anthropic: ({ size }) => (
    <GlyphFrame size={size}>
      <path
        fillRule="evenodd"
        d="M1.8 19 6.9 5h2.5L14.5 19H12l-1-2.9H5.3L4.3 19ZM6 14h4.2L8.1 8.3Z"
      />
      <path d="M15.6 5h2.5l4 14h-2.5Z" />
    </GlyphFrame>
  ),
  openai: ({ size }) => <OpenAIIcon size={size} className="size-full" />,
  gemini: ({ size }) => (
    <GlyphFrame size={size}>
      <path d="M12 1.5C12.7 7.6 16.4 11.3 22.5 12 16.4 12.7 12.7 16.4 12 22.5 11.3 16.4 7.6 12.7 1.5 12 7.6 11.3 11.3 7.6 12 1.5Z" />
    </GlyphFrame>
  ),
  xai: ({ size }) => (
    <GlyphStroke size={size}>
      <circle cx={12} cy={12} r={8.5} />
      <path d="M6 18.5 18 5.5" />
    </GlyphStroke>
  ),
  deepseek: ({ size }) => (
    <GlyphFrame size={size}>
      <path
        fillRule="evenodd"
        d="M2.5 13.2C2.5 8.9 6.3 5.8 11 5.8c3.1 0 5.6 1.2 7.2 3.3l3.3-1.9-1 3.9c.3.7.5 1.5.5 2.3 0 3.8-3.9 6.7-8.7 6.7-5 0-9.8-2.6-9.8-6.9ZM8 11.3a1.15 1.15 0 1 0 0 2.3 1.15 1.15 0 0 0 0-2.3Z"
      />
    </GlyphFrame>
  ),
  kimi: ({ size }) => (
    <GlyphFrame size={size}>
      <path d="M5.5 4h2.7v6.4L14.4 4h3.4l-6.4 6.9 7 9.1h-3.3l-5.4-7.2-1.5 1.6V20H5.5Z" />
      <circle cx={19.3} cy={5.4} r={1.6} />
    </GlyphFrame>
  ),
  minimax: ({ size }) => (
    <GlyphStroke size={size}>
      <path d="M3.5 17.5V10a2.75 2.75 0 0 1 5.5 0v6a2.75 2.75 0 0 0 5.5 0V8a2.75 2.75 0 0 1 5.5 0v9.5" />
    </GlyphStroke>
  ),
  cursor: ({ size }) => (
    <GlyphFrame size={size}>
      <path d="M12 2 20.7 7 12 12 3.3 7Z" />
      <path fillOpacity={0.6} d="M3.3 7 12 12v10l-8.7-5Z" />
      <path fillOpacity={0.35} d="M20.7 7v10L12 22V12Z" />
    </GlyphFrame>
  ),
  opencode: ({ size }) => <OpenCodeIcon size={size} className="size-full" />,
  pi: ({ size }) => <PiIcon size={size} className="size-full" />,
  droid: ({ size }) => (
    <GlyphStroke size={size}>
      <path d="M12 3v18M4.2 7.5l15.6 9M4.2 16.5l15.6-9" />
    </GlyphStroke>
  ),
  antigravity: ({ size }) => (
    <GlyphStroke size={size}>
      <path d="M3.5 19.5C8.5 15.5 9 8 12 4.5c3 3.5 3.5 11 8.5 15" />
    </GlyphStroke>
  ),
  muse: ({ size }) => (
    <GlyphStroke size={size}>
      <path d="M4.5 19V6l7.5 8L19.5 6v13" />
    </GlyphStroke>
  ),
  zcode: ({ size }) => (
    <GlyphStroke size={size}>
      <path d="M6 6h12L6 18h12" />
    </GlyphStroke>
  ),
  generic: ({ size }) => (
    <GlyphStroke size={size}>
      <circle cx={12} cy={12} r={8} />
      <circle cx={12} cy={12} r={1.5} fill="currentColor" />
    </GlyphStroke>
  )
}

export type ProviderMonochromeIconProps = Readonly<{
  glyph: ModelVendorGlyphId
  size?: 12 | 14 | 16
  className?: string
}>

export function ProviderMonochromeIcon({
  glyph,
  size = 14,
  className
}: ProviderMonochromeIconProps): React.JSX.Element {
  const Glyph = GLYPHS[glyph]
  return (
    <span
      data-model-vendor-glyph={glyph}
      aria-hidden="true"
      className={cn('inline-flex shrink-0 items-center justify-center text-current', className)}
      style={{ width: size, height: size }}
    >
      <Glyph size={size} />
    </span>
  )
}
