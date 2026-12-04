import type { Worker } from 'node:worker_threads'
import { app, MessageChannelMain, utilityProcess } from 'electron'
import { traceJournalReaderHost } from '@shared/orca-memory-lifecycle-trace'
import type { CrashReportBreadcrumbData } from '@shared/crash-reporting/crash-reporting'
import { recordDurableCrashBreadcrumb } from '@main/crash-reporting/breadcrumbs/durable-crash-breadcrumb'
import {
  UtilityWorkerHostCrashLoop,
  type UtilityWorkerHostCrashCap
} from '@main/utility-worker-host/utility-worker-host-crash-loop'
import { HostedWorker } from '@main/utility-worker-host/hosted-worker'
import {
  asError,
  flushHostAcks,
  queueHostAck,
  stopChild,
  type Host
} from '@main/utility-worker-host/utility-worker-host-process'
import {
  recordUtilityWorkerHeapPressure,
  utilityWorkerHostExitData,
  utilityWorkerOutOfMemoryData
} from '@main/utility-worker-host/utility-worker-heap-report'
import {
  UtilityWorkerHostPausedError,
  type HostedWorkerThread,
  type UtilityWorkerHostEvent,
  type UtilityWorkerHostRequest,
  type UtilityWorkerSpawn
} from '@main/utility-worker-host/utility-worker-host-protocol'
const HOST_READY_TIMEOUT_MS = 4_000
const RETRY_FIRST_MS = 1_000
const RETRY_MAX_MS = 60_000
const HOST_IDLE_EXIT_MS = 30_000
let quitting = false
const RESOURCE_START_FAILURES = new Set(['ERR_WORKER_OUT_OF_MEMORY', 'ERR_WORKER_INIT_FAILED'])
export class UtilityWorkerHost {
  private host?: Host
  private readonly neverHost = new Set<string>()
  private retryAt = 0
  private retryMs = 0
  private nextId = 0
  private readonly crashLoop?: UtilityWorkerHostCrashLoop

  constructor(
    private readonly serviceName: string,
    private readonly entryPath: () => string,
    private readonly spawnInProcess: (spawn: UtilityWorkerSpawn) => Worker,
    private readonly exitContext?: (
      workers: readonly HostedWorkerThread[]
    ) => CrashReportBreadcrumbData,
    crashCap?: UtilityWorkerHostCrashCap,
    private readonly relayBudgetBytes?: number
  ) {
    this.crashLoop = crashCap && new UtilityWorkerHostCrashLoop(serviceName, crashCap)
    app.once('will-quit', () => {
      quitting = true
      if (this.host && !this.host.retired) {
        flushHostAcks(this.host)
      }
    })
  }

  spawn(spawn: UtilityWorkerSpawn): HostedWorkerThread {
    this.crashLoop?.throwIfPaused()
    if (this.neverHost.has(spawn.filename) || Date.now() < this.retryAt) {
      return this.spawnInProcess(spawn)
    }
    let host: Host
    try {
      host = this.liveHost()
    } catch {
      this.backOff()
      return this.spawnInProcess(spawn)
    }
    const id = ++this.nextId
    const { port1, port2 } = new MessageChannelMain()
    const worker = new HostedWorker(id, spawn, port2, this.serviceName, {
      startFailed: (error) => this.startFailed(host, worker, error),
      portLost: () => {
        if (!host.retired && host.ready) {
          host.exitContext ??= this.exitContext?.([...host.workers.values()])
          this.countLoss(host)
          if (this.host === host) {
            this.host = undefined
          }
        }
      },
      outOfMemory: () => this.workerOutOfMemory(host, worker),
      exited: (exited) => {
        flushHostAcks(host)
        if (!host.lossCounted && host.workers.get(id) === exited) {
          host.workers.delete(id)
          this.scheduleIdleExit(host)
        }
      },
      ack: (seq) => queueHostAck(host, seq)
    })
    host.workers.set(id, worker)
    clearTimeout(host.idleTimer)
    host.idleTimer = undefined
    const { inProcessWorkerData: _inProcess, ...hosted } = spawn
    const request: Extract<UtilityWorkerHostRequest, { type: 'spawn' }> = {
      type: 'spawn',
      id,
      ...hosted
    }
    if (host.ready) {
      try {
        host.child.postMessage(request, [port1])
      } catch (error) {
        port1.close()
        worker.finish(1)
        throw error
      }
    } else {
      host.queued.push({ request, port: port1 })
    }
    return worker
  }

  get pauseMessage(): string | null {
    return this.crashLoop?.pauseMessage ?? null
  }
  retry(): void {
    this.crashLoop?.retry()
  }

  private liveHost(): Host {
    if (this.host && !this.host.retired) {
      return this.host
    }
    const child = utilityProcess.fork(this.entryPath(), [], {
      serviceName: this.serviceName,
      stdio: ['ignore', 'ignore', 'pipe']
    })
    const host: Host = {
      child,
      ready: false,
      queued: [],
      workers: new Map(),
      pendingAcks: [],
      retired: false,
      lossCounted: false,
      readyTimer: setTimeout(() => this.giveUp(host, 'ready-timeout'), HOST_READY_TIMEOUT_MS)
    }
    this.host = host
    child.stderr?.on('data', (chunk: Buffer) => {
      console.error(`[${this.serviceName}]`, String(chunk).trimEnd())
    })
    child.on('message', (event: UtilityWorkerHostEvent) => this.receive(host, event))
    child.on('error', () => undefined)
    child.on('exit', (code) => this.exited(host, code))
    traceJournalReaderHost(this.serviceName, child)
    return host
  }

  private receive(host: Host, event: UtilityWorkerHostEvent): void {
    if (host.retired) {
      return
    }
    if (event.type === 'heap') {
      host.heap = event.report
      recordUtilityWorkerHeapPressure(this.serviceName, event.report, [...host.workers.values()])
      return
    }
    clearTimeout(host.readyTimer)
    host.ready = true
    this.retryMs = 0
    if (this.relayBudgetBytes !== undefined) {
      host.child.postMessage({ type: 'budget', bytes: this.relayBudgetBytes })
    }
    for (const { request, port } of host.queued.splice(0)) {
      try {
        host.child.postMessage(request, [port])
      } catch (error) {
        port.close()
        host.workers.get(request.id)?.fail(asError(error), 1)
      }
    }
  }

  private backOff(): void {
    this.retryMs = Math.min(Math.max(this.retryMs * 2, RETRY_FIRST_MS), RETRY_MAX_MS)
    this.retryAt = Date.now() + this.retryMs
  }

  private countLoss(host: Host): void {
    if (!host.lossCounted && !quitting) {
      host.lossCounted = true
      this.crashLoop?.record()
    }
  }
  private startFailed(
    host: Host,
    worker: HostedWorker,
    error: NodeJS.ErrnoException | undefined
  ): void {
    host.workers.delete(worker.id)
    if (error?.code && RESOURCE_START_FAILURES.has(error.code)) {
      this.workerOutOfMemory(host, worker, error.code)
      worker.fail(error, 1)
    } else {
      this.neverHost.add(worker.spawn.filename)
      recordDurableCrashBreadcrumb('utility_worker_host_unavailable', {
        serviceName: this.serviceName,
        reason: 'worker-start-failed',
        role: worker.spawn.name,
        workers: host.workers.size,
        retryMs: null
      })
      this.adoptOrFail(worker)
    }
    this.scheduleIdleExit(host)
  }

  private adoptOrFail(worker: HostedWorker): void {
    const paused = this.pauseMessage
    if (paused !== null) {
      worker.fail(new UtilityWorkerHostPausedError(paused), 1)
      return
    }
    try {
      worker.adopt(this.spawnInProcess(worker.spawn))
    } catch (error) {
      worker.fail(asError(error), 1)
    }
  }
  private workerOutOfMemory(host: Host, worker: HostedWorker, code?: string): void {
    if (!quitting && !host.lossCounted) {
      recordDurableCrashBreadcrumb('worker_thread_failed', {
        ...utilityWorkerOutOfMemoryData(this.serviceName, worker, host.heap, code),
        ...this.exitContext?.([worker])
      })
    }
    if (!host.lossCounted) {
      this.crashLoop?.record()
    }
  }

  private scheduleIdleExit(host: Host): void {
    if (host.retired || host.workers.size > 0 || host.idleTimer) {
      return
    }
    host.idleTimer = setTimeout(() => {
      if (host.workers.size === 0) {
        this.retire(host)
        stopChild(host)
      }
    }, HOST_IDLE_EXIT_MS)
    host.idleTimer.unref?.()
  }
  private giveUp(host: Host, reason: 'ready-timeout' | 'exited-before-ready'): void {
    if (host.retired) {
      return
    }
    this.backOff()
    recordDurableCrashBreadcrumb('utility_worker_host_unavailable', {
      serviceName: this.serviceName,
      reason,
      workers: host.workers.size,
      retryMs: this.retryMs
    })
    const workers = [...host.workers.values()]
    this.retire(host)
    stopChild(host)
    for (const worker of workers) {
      if (worker.terminating) {
        worker.finish(0)
      } else {
        this.adoptOrFail(worker)
      }
    }
  }

  private exited(host: Host, code: number): void {
    if (host.retired) {
      return
    }
    if (!host.ready) {
      this.giveUp(host, 'exited-before-ready')
      return
    }
    const workers = [...host.workers.values()]
    this.retire(host)
    if (!quitting) {
      recordDurableCrashBreadcrumb('utility_worker_host_exited', {
        ...utilityWorkerHostExitData(this.serviceName, code, workers, host.heap),
        ...(host.exitContext ?? this.exitContext?.(workers))
      })
    }
    this.countLoss(host)
    const error = new Error(`${this.serviceName} exited (${code})`)
    for (const worker of workers) {
      worker.failAfterDrain(error, code)
    }
  }

  private retire(host: Host): void {
    flushHostAcks(host)
    host.retired = true
    clearTimeout(host.readyTimer)
    clearTimeout(host.idleTimer)
    host.workers.clear()
    for (const { port } of host.queued.splice(0)) {
      port.close()
    }
    if (this.host === host) {
      this.host = undefined
    }
  }
}
