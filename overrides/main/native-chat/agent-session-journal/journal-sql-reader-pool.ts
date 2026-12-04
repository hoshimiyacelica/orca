import type { LegacyProofCursor } from '@main/native-chat/agent-session-journal/journal-legacy-source-proof'
import {
  JournalSqlForkReader,
  JournalSqlConversionReader
} from '@main/native-chat/agent-session-journal/journal-sql-reader-reservations'
import { ReaderSlot } from '@main/native-chat/agent-session-journal/journal-sql-reader-slot'
import { JOURNAL_SQL_READERS } from '@main/native-chat/agent-session-journal/journal-sql-reader-requests'
import type { JournalForkPreparationInput } from '@main/native-chat/agent-session-journal/journal-fork-preparation'
import {
  throwIfSignalAborted,
  waitForPromiseWithSignal
} from '@shared/concurrency/abort-signal-reason'
import type { JournalOutlineCache } from '@main/native-chat/agent-session-journal/journal-domain-outline'
import type { JournalLegacyChatComparison } from '@main/native-chat/agent-session-journal/journal-sql-reader-protocol'
import {
  currentWorkerEntryLayout,
  resolveWorkerThreadEntryPath
} from '@main/worker-threads/worker-thread-entry-path'
import type { JournalSqlDatabaseRead } from '@main/native-chat/agent-session-journal/journal-sql-database-read'
import type { JournalSqlPointRead } from '@main/native-chat/agent-session-journal/journal-sql-point-read'
import { requestJournalSqlPoint } from '@main/native-chat/agent-session-journal/journal-sql-point-request'
import type { BackfillPromptEligibility } from '@main/native-chat/agent-session-journal/journal-sql-point-request'
import type { AgentSessionHistoryResult } from '@shared/agent-session/agent-session-wire'
import type {
  JournalDomainHistoryFrame,
  JournalDomainHistoryRequest,
  JournalDomainHistoryWork
} from '@main/native-chat/agent-session-journal/journal-domain-history-page'
import { JournalReaderAdmission } from '@main/native-chat/agent-session-journal/journal-sql-reader-admission'
import { JournalReaderReplyCredit } from '@main/native-chat/agent-session-journal/journal-sql-reader-reply-credit'
import { trackJournalReaderRetention } from '@main/native-chat/agent-session-journal/journal-sql-reader-retention'
import type { JournalReaderRetention } from '@main/native-chat/agent-session-journal/journal-sql-reader-retention'
import {
  JournalSqlReaderIdleShrink,
  retireJournalReaderSlot,
  shrinkIdleBurstReaders
} from '@main/native-chat/agent-session-journal/journal-sql-reader-burst-shrink'
import { createJournalReaderTrace } from '@shared/orca-memory-lifecycle-trace'

export class JournalSqlReaderPool {
  private readonly slots: ReaderSlot[] = []
  private readonly trace = createJournalReaderTrace(this.slots)
  private readonly retiring = new Set<Promise<void>>()
  private readonly idleShrink = new JournalSqlReaderIdleShrink({
    onBurstShrink: () =>
      !this.closed &&
      shrinkIdleBurstReaders(
        this.slots,
        [this.forkSlot, this.conversionSlot],
        this.replaced,
        this.retiring
      ),
    onWarmShrink: () =>
      !this.closed &&
      shrinkIdleBurstReaders(this.slots, [this.forkSlot], this.replaced, this.retiring, 0, (r) => {
        if (this.conversionSlot === r) {
          this.conversionSlot = undefined
        }
      })
  })
  private closed = false
  private closing?: Promise<void>
  private conversionSlot?: ReaderSlot
  private sourceLease?: AbortController
  private sourceRelease?: PromiseWithResolvers<void>
  private forkSlot?: ReaderSlot
  private forkRelease?: PromiseWithResolvers<void>
  private readonly replyCredit = new JournalReaderReplyCredit()
  private readonly replaced = { receivedBytes: 0, consumedBytes: 0, creditWaitsExpired: 0 }

  constructor(
    private readonly filename: string,
    private readonly originalFilename: string,
    private readonly workerPath = resolveWorkerThreadEntryPath(
      currentWorkerEntryLayout(__dirname),
      'journal-sql-reader-entry.js'
    ),
    private readonly cacheOutline?: (cache: JournalOutlineCache) => void,
    private readonly assertReadable?: () => void,
    private readonly backfillPromptEligibility?: BackfillPromptEligibility
  ) {
    trackJournalReaderRetention(this)
  }

  retention(): JournalReaderRetention {
    const total: JournalReaderRetention = {
      inFlight: 0,
      unconsumed: 0,
      waiting: 0,
      oldestWaitMs: 0,
      ...this.replaced,
      outstandingBytes: this.replyCredit.outstandingBytes()
    }
    for (const slot of this.slots) {
      const stats = slot.admissionStats()
      total.inFlight += stats.inFlight
      total.unconsumed += stats.unconsumed
      total.waiting += stats.waiting
      total.oldestWaitMs = Math.max(total.oldestWaitMs, stats.oldestWaitMs)
      total.receivedBytes += stats.receivedBytes
      total.consumedBytes += stats.consumedBytes
      total.creditWaitsExpired += stats.creditWaitsExpired
      total.outstandingBytes += stats.unreleasedBytes
    }
    return total
  }

  async prepareFork(
    input: JournalForkPreparationInput,
    signal?: AbortSignal
  ): Promise<JournalSqlForkReader> {
    while (this.forkRelease) {
      if (this.closed) {
        throw new Error('journal reader pool is closed')
      }
      throwIfSignalAborted(signal)
      const current = this.forkRelease.promise
      await waitForPromiseWithSignal(current, signal)
    }
    throwIfSignalAborted(signal)
    const slot = this.slot(true)
    this.forkSlot = slot
    const gate = Promise.withResolvers<void>()
    this.forkRelease = gate
    const release = () => {
      if (this.forkRelease === gate) {
        this.forkSlot = undefined
        this.forkRelease = undefined
        gate.resolve()
      }
    }
    try {
      return await slot.prepareFork(input, release)
    } catch (error) {
      release()
      throw error
    }
  }

  async domainHistory(request: JournalDomainHistoryRequest): Promise<AgentSessionHistoryResult> {
    return (await this.domainHistoryFrame(request)).result
  }
  async domainHistoryFrame(
    request: JournalDomainHistoryRequest,
    work?: JournalDomainHistoryWork,
    signal?: AbortSignal
  ): Promise<JournalDomainHistoryFrame> {
    const response = await this.slot().request(
      {
        kind: 'domain-history',
        request,
        ...(work ? { work } : {})
      },
      { signal }
    )
    if (response.type !== 'page') {
      throw new Error('journal reader returned no domain history page')
    }
    return {
      result: response.result,
      ...(response.work ? { work: response.work } : {}),
      ...(response.acceptedUnopened === undefined
        ? {}
        : { acceptedUnopened: response.acceptedUnopened })
    }
  }

  async prepareConversion(sessionId: string): Promise<JournalSqlConversionReader | null> {
    return (await this.conversionReader()).prepareConversion(sessionId)
  }
  async compareLegacyChat(sessionId: string): Promise<JournalLegacyChatComparison | null> {
    await this.releaseSourceLease()
    const response = await this.slot().request({ kind: 'legacy-compare', sessionId })
    if (response.type !== 'legacy-compare') {
      throw new Error('journal reader returned no legacy compare')
    }
    return response.result
  }

  async legacyProof(cursor: LegacyProofCursor) {
    const response = await (await this.conversionReader()).request({ kind: 'legacy-proof', cursor })
    if (response.type !== 'legacy-proof') {
      throw new Error('legacy proof reader returned no page')
    }
    return response.page
  }
  private async conversionReader(): Promise<ReaderSlot> {
    await this.releaseSourceLease()
    if (!this.conversionSlot || this.conversionSlot.failed) {
      this.conversionSlot = this.slot()
    }
    return this.conversionSlot
  }

  async recycleSourceReaders(): Promise<AbortController | null> {
    if (
      this.closed ||
      this.sourceLease ||
      this.forkSlot ||
      this.slots.some((slot) => slot.pendingCount !== 0)
    ) {
      return null
    }
    const lease = new AbortController()
    this.sourceLease = lease
    this.sourceRelease = Promise.withResolvers<void>()
    this.idleShrink.clear()
    const retired = this.slots.splice(0)
    this.trace?.retireAll()
    this.conversionSlot = undefined
    try {
      await Promise.all([...this.retiring, ...retired.map((slot) => slot.close())])
      return lease
    } catch (error) {
      this.releaseSourceReaders(lease)
      throw error
    }
  }

  releaseSourceReaders(lease: AbortController): void {
    if (this.sourceLease === lease) {
      this.sourceLease = undefined
      this.sourceRelease?.resolve()
      this.sourceRelease = undefined
    }
  }

  private async releaseSourceLease(): Promise<void> {
    if (this.sourceLease) {
      this.sourceLease.abort()
      await this.sourceRelease?.promise
    }
  }

  async importState(sessionId: string) {
    const response = await this.slot().request({ kind: 'import-state', sessionId })
    if (response.type !== 'import-state') {
      throw new Error('journal reader returned no import state')
    }
    return response.state
  }

  async conversionStorage(sessionId?: string, sizedAt?: string) {
    const reader = await this.conversionReader()
    const response = await reader.request({ kind: 'conversion-storage', sessionId, sizedAt })
    if (response.type !== 'conversion-storage') {
      throw new Error('journal reader returned no conversion storage')
    }
    return response.storage
  }

  async database(operation: JournalSqlDatabaseRead, options?: { signal?: AbortSignal }) {
    const response = await this.slot(false, operation).request(
      { kind: 'database', operation },
      options
    )
    if (response.type !== 'database') {
      throw new Error('journal reader returned no database result')
    }
    return response.result
  }

  point(request: JournalSqlPointRead, options?: { signal?: AbortSignal }) {
    return requestJournalSqlPoint(
      () => this.slot().request({ kind: 'point', request }, options),
      request,
      options?.signal,
      this.cacheOutline,
      this.backfillPromptEligibility
    )
  }

  private slot(forFork = false, databaseRead?: JournalSqlDatabaseRead): ReaderSlot {
    if (this.closed) {
      throw new Error('journal SQL reader pool is closed')
    }
    if (databaseRead?.kind !== 'records') {
      this.assertReadable?.()
    }
    for (let index = this.slots.length - 1; index >= 0; index--) {
      if (this.slots[index]!.failed) {
        retireJournalReaderSlot(this.slots, index, this.replaced, this.retiring)
      }
    }
    let slot = this.slots
      .filter((slot) => slot !== this.forkSlot && (!forFork || slot !== this.conversionSlot))
      .toSorted((a, b) => a.pendingCount - b.pendingCount)[0]
    if ((!slot || slot.pendingCount > 0) && this.slots.length < JOURNAL_SQL_READERS) {
      slot = new ReaderSlot(
        this.filename,
        this.originalFilename,
        this.workerPath,
        new JournalReaderAdmission(),
        this.replyCredit
      )
      this.slots.push(slot)
      this.trace?.attach(slot)
    }
    this.idleShrink.onSlotUsed(this.slots.length, this.slots.indexOf(slot!))
    return slot!
  }

  close(): Promise<void> {
    this.idleShrink.clear()
    this.sourceLease?.abort()
    this.closed = true
    this.forkRelease?.resolve()
    this.trace?.retireAll()
    return (this.closing ??= Promise.all([
      this.sourceRelease?.promise,
      ...this.retiring,
      ...this.slots.map((slot) => slot.close())
    ]).then(() => {}))
  }
}
export { JournalSqlForkReader, JournalSqlConversionReader }
