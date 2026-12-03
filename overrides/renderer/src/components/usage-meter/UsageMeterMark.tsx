import React from 'react'
import { ProviderIcon } from '@/components/status-bar/usage/provider-usage-panel'
import type { ProviderRateLimits } from '@shared/agent-usage/rate-limits/rate-limit-types'

const SINGLE_INK_CLASS =
  'inline-flex shrink-0 items-center justify-center text-current [&_svg]:fill-current [&_svg_*]:fill-current [&_img]:grayscale [&_img]:brightness-150'

export function UsageMeterMark({
  provider,
  size
}: {
  provider: ProviderRateLimits['provider']
  size: number
}): React.JSX.Element {
  return (
    <span className={SINGLE_INK_CLASS} style={{ width: size, height: size }}>
      <ProviderIcon provider={provider} size={size} />
    </span>
  )
}
