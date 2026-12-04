import type React from 'react'
import { AiVaultScanProgressStrip as UpstreamAiVaultScanProgressStrip } from '@upstream/components/right-sidebar/ai-vault/scanning/AiVaultScanProgressStrip'

export function AiVaultScanProgressStrip(
  props: React.ComponentProps<typeof UpstreamAiVaultScanProgressStrip>
): React.JSX.Element {
  const active = props.active ?? props.progress.settledAt === null
  return active ? <UpstreamAiVaultScanProgressStrip {...props} /> : <div hidden />
}
