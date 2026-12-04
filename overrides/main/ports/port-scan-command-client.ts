import { existsSync } from 'node:fs'
import type { Worker } from 'node:worker_threads'
import { traceWorkerCall, traceWorkerLifecycle } from '@shared/orca-memory-lifecycle-trace'
import { spawnWorkerThread } from '@main/worker-threads/worker-thread-spawn'
import type { WorkerThreadFactory } from '@main/worker-threads/worker-thread-transport'
import {
  currentWorkerEntryLayout,
  resolveWorkerThreadEntryPath,
  type WorkerEntryLayout
} from '@main/worker-threads/worker-thread-entry-path'
import { WorkerThreadRequestQueue } from '@main/worker-threads/worker-thread-request-queue'
import {
  PORT_SCAN_COMMAND_TIMEOUT_MS,
  PortScanCommandTimeoutError,
  type DarwinPortScanOperation,
  type PortScanCommandRequest,
  type PortScanCommandResponse
} from '@main/ports/port-scan-command-protocol'

export const WORKER_STALL_GRACE_MS = 26_000
export const CALL_DEADLINE_MS = PORT_SCAN_COMMAND_TIMEOUT_MS + WORKER_STALL_GRACE_MS
export const IDLE_TEARDOWN_MS = 150_000
export const MAX_CONSECUTIVE_DEATHS = 3
export const MAX_QUEUED_CALLS = 8

export type PortScanCommandResult = { stdout: string; spawnMs: number }
export type PortScanWorkerFactory = WorkerThreadFactory

class PortScanWorkerUnavailableError extends Error {}

export function isPortScanWorkerUnavailableError(error: unknown): boolean {
  return error instanceof PortScanWorkerUnavailableError
}
export class PortScanCommandClient {
  private readonly requests: WorkerThreadRequestQueue<
    PortScanCommandRequest,
    PortScanCommandResponse
  >

  constructor(options: { workerFactory: PortScanWorkerFactory; log?: (message: string) => void }) {
    const log = options.log ?? ((message: string) => console.warn(message))
    this.requests = new WorkerThreadRequestQueue({
      factory: options.workerFactory,
      idleTeardownMs: IDLE_TEARDOWN_MS,
      maxConsecutiveDeaths: MAX_CONSECUTIVE_DEATHS,
      queueCap: {
        maxQueuedCalls: MAX_QUEUED_CALLS,
        describeFull: (request) => `Port scan command queue is full; dropped ${request.command}.`
      },
      createUnavailableError: (message) => new PortScanWorkerUnavailableError(message),
      describeTimeout: (timeoutMs) => `Port scan probe worker stalled after ${timeoutMs}ms`,
      describeExit: (code) => `Port scan probe worker exited with code ${code}`,
      describeCrashLoop: (lastError) => `Port scan probe worker crashed repeatedly (${lastError})`,
      onUnavailable: (err) =>
        log(`[workspace-ports] probe worker unavailable. ${errorMessage(err)}`)
    })
  }

  async run(
    command: string,
    args: string[],
    darwinOperation?: DarwinPortScanOperation,
    linuxSocketInodes?: number[]
  ): Promise<PortScanCommandResult> {
    traceWorkerCall('orca-port-scan')
    const response = await this.requests.dispatch(
      (id) => ({
        id,
        command,
        args,
        ...(darwinOperation ? { darwinOperation } : {}),
        ...(linuxSocketInodes ? { linuxSocketInodes } : {})
      }),
      CALL_DEADLINE_MS
    )
    if (response.ok) {
      return { stdout: response.stdout, spawnMs: response.spawnMs }
    }
    throw response.timedOut
      ? new PortScanCommandTimeoutError(response.error)
      : new Error(response.error)
  }
}

function errorMessage(error: unknown): string {
  return error instanceof Error ? error.message : String(error)
}

const WORKER_ENTRY_FILENAME = 'port-scan-command-worker-entry.js'

export type { WorkerEntryLayout }

export function resolveWorkerEntryPath(layout: WorkerEntryLayout): string {
  return resolveWorkerThreadEntryPath(layout, WORKER_ENTRY_FILENAME)
}

function defaultWorkerFactory(): Worker {
  const workerPath = resolveWorkerEntryPath(currentWorkerEntryLayout(__dirname))
  if (!existsSync(workerPath)) {
    throw new Error(`Port scan command worker entry not found: ${workerPath}`)
  }
  const worker = spawnWorkerThread(workerPath, { name: 'orca-port-scan' })
  traceWorkerLifecycle('orca-port-scan', worker)
  return worker
}

let sharedClient: PortScanCommandClient | null = null

export function runPortScanCommand(
  command: string,
  args: string[],
  darwinOperation?: DarwinPortScanOperation,
  linuxSocketInodes?: number[]
): Promise<PortScanCommandResult> {
  sharedClient ??= new PortScanCommandClient({ workerFactory: defaultWorkerFactory })
  return sharedClient.run(command, args, darwinOperation, linuxSocketInodes)
}
