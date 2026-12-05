import { withSessionParseCacheScan } from '@main/ai-vault/parse-cache/session-parse-cache-store'
import { scanAiVaultSessions as scanUpstreamSessions } from '@upstream-main/ai-vault/session-scanner'
import type { AiVaultScanOptions } from '@upstream-main/ai-vault/session-scanner-types'

export function scanAiVaultSessions(options?: AiVaultScanOptions) {
  return withSessionParseCacheScan(() => scanUpstreamSessions(options))
}
