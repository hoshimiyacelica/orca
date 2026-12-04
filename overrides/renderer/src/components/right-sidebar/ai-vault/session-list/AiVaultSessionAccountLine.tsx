import type React from 'react'
import { useTranslate } from '@/i18n/use-translate'
import { cn } from '@/lib/class-names'
import { useAiVaultSessionAccount } from '@/components/right-sidebar/ai-vault/accounts/ai-vault-session-account'
import type { AiVaultSession } from '@shared/ai-vault/contracts/ai-vault-types'

export function SessionAccountLine({ session }: { session: AiVaultSession }): React.JSX.Element {
  const t = useTranslate()
  const accountLabel = useAiVaultSessionAccount(session)
  return (
    <div
      data-testid="ai-vault-session-account"
      className="flex min-w-0 items-baseline gap-1.5 text-[11px] leading-4 text-foreground-tertiary"
    >
      <span className="shrink-0">{t('aiVault.sessionAccount', 'Account')}</span>
      <span
        className={cn(
          'min-w-0 select-text truncate',
          accountLabel ? 'text-muted-foreground' : 'text-foreground-quaternary'
        )}
        title={accountLabel ?? undefined}
      >
        {accountLabel ?? t('aiVault.sessionAccountUnknown', 'Unknown')}
      </span>
    </div>
  )
}
