import { appendFileSync } from 'node:fs'
import type { Worker } from 'node:worker_threads'
import type { UtilityProcess } from 'electron'
import { JOURNAL_SQL_READER_HOST_NAME } from '@main/native-chat/agent-session-journal/journal-sql-reader-host-name'

const tracePath = process.env.ORCA_FORK_MEMORY_LIFECYCLE_TRACE
let sequence = 0

type DelayedWorker = 'orca-environment-store' | 'orca-port-scan' | 'orca-command-path-directory'

type ReaderOperation = (...args: never[]) => Promise<unknown>
type ObservedReaderSlot = {
  readonly pendingCount: number
  request: ReaderOperation
  prepareFork: ReaderOperation
  prepareConversion: ReaderOperation
  close: () => Promise<void>
}

type ReaderSlotEvent = 'reader-slot-spawn' | 'reader-slot-retire'
type ReaderRead = { poolId: number; readId: number; slotIndex: number; busySlots: number }
type TraceEvent =
  | { event: ReaderSlotEvent; poolId: number; slotIndex: number; slotCount: number }
  | ({ event: 'reader-read-start' } & ReaderRead)
  | ({ event: 'reader-read-complete'; outcome: 'fulfilled' | 'rejected' } & ReaderRead)
  | { event: 'reader-host-start'; hostId: number; hostPid: number | undefined }
  | { event: 'reader-host-exit'; hostId: number; code: number }
  | { event: 'worker-call'; worker: DelayedWorker }
  | { event: 'worker-start' | 'worker-stop'; worker: DelayedWorker; threadId: number }

function appendTrace(event: TraceEvent): void {
  if (!tracePath) {
    return
  }
  try {
    const line = JSON.stringify({ timestamp: Date.now(), pid: process.pid, ...event })
    appendFileSync(tracePath, `${line}\n`, { mode: 0o600 })
  } catch {}
}

export function createJournalReaderTrace(slots: readonly ObservedReaderSlot[]) {
  if (!tracePath) {
    return
  }
  const poolId = ++sequence
  const liveSlots: ObservedReaderSlot[] = []
  const slot = (event: ReaderSlotEvent, slotIndex: number): void => {
    appendTrace({ event, poolId, slotIndex, slotCount: slots.length })
  }
  const busySlots = (): number => slots.filter(({ pendingCount }) => pendingCount > 0).length
  function observeRead<Args extends unknown[], Result>(
    reader: ObservedReaderSlot,
    read: (...args: Args) => Promise<Result>
  ): (...args: Args) => Promise<Result> {
    return (...args) => {
      const slotIndex = slots.indexOf(reader)
      const result = read(...args)
      if (slotIndex === -1) {
        return result
      }
      const event = { poolId, readId: ++sequence, slotIndex }
      appendTrace({ event: 'reader-read-start', ...event, busySlots: busySlots() })
      const complete = (outcome: 'fulfilled' | 'rejected'): void => {
        appendTrace({ event: 'reader-read-complete', ...event, busySlots: busySlots(), outcome })
      }
      void result.then(
        () => complete('fulfilled'),
        () => complete('rejected')
      )
      return result
    }
  }
  return {
    attach(reader: ObservedReaderSlot): void {
      liveSlots.push(reader)
      slot('reader-slot-spawn', slots.length - 1)
      reader.request = observeRead(reader, reader.request.bind(reader))
      reader.prepareFork = observeRead(reader, reader.prepareFork.bind(reader))
      reader.prepareConversion = observeRead(reader, reader.prepareConversion.bind(reader))
      const close = reader.close.bind(reader)
      reader.close = () => {
        const result = close()
        const index = liveSlots.indexOf(reader)
        if (index !== -1 && !slots.includes(reader)) {
          liveSlots.splice(index, 1)
          slot('reader-slot-retire', index)
        }
        return result
      }
    },
    retireAll(): void {
      for (const [index] of liveSlots.entries()) {
        slot('reader-slot-retire', index)
      }
      liveSlots.length = 0
    }
  }
}

export function traceJournalReaderHost(serviceName: string, child: UtilityProcess): void {
  if (!tracePath || serviceName !== JOURNAL_SQL_READER_HOST_NAME) {
    return
  }
  const hostId = ++sequence
  child.once('spawn', () => appendTrace({ event: 'reader-host-start', hostId, hostPid: child.pid }))
  child.once('exit', (code) => appendTrace({ event: 'reader-host-exit', hostId, code }))
}

export function traceWorkerCall(worker: DelayedWorker): void {
  if (tracePath) {
    appendTrace({ event: 'worker-call', worker })
  }
}

export function traceWorkerLifecycle(worker: DelayedWorker, thread: Worker | undefined): void {
  if (!tracePath || !thread) {
    return
  }
  const { threadId } = thread
  let stopped = false
  const recordStop = (): void => {
    if (!stopped) {
      stopped = true
      appendTrace({ event: 'worker-stop', worker, threadId })
    }
  }
  thread.once('exit', recordStop)
  const terminate = thread.terminate
  thread.terminate = function () {
    const termination = terminate.call(this)
    void termination.then(recordStop, () => {})
    return termination
  }
  appendTrace({ event: 'worker-start', worker, threadId })
}
