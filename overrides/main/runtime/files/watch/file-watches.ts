import {
  getRuntimeFileWatcherLeases,
  registerRuntimeFileWatcherRelease
} from '@main/runtime/files/watch/file-watcher-leases'
import {
  requireLocalRuntimeFileRoute,
  requireRuntimeFileProvider,
  runtimeFileSshTargetId,
  resolveFileExplorerPath
} from '@main/runtime/files/file-target'
import type { RuntimeFileCommandHost } from '@main/runtime/files/file-command-host'
import { stat } from 'node:fs/promises'
import { resolve } from 'node:path'
import { isWslUncPath } from '@shared/file-access/wsl-paths'
import { waitForPromiseWithSignal } from '@shared/concurrency/abort-signal-reason'
import {
  isUnavailablePathError,
  watchForPathAvailability
} from '@main/filesystem/path-availability-watch'
import { isPathOutsideAllowedDirectoriesError } from '@shared/file-access/local-file-access'
import type { DirEntry } from '@shared/file-listing/directory-entry'
import type { FsChangeEvent } from '@shared/file-watch/filesystem-change-event'
import { sortDirEntries } from '@shared/file-listing/file-name-sort'
import { resolveAuthorizedPath } from '@main/ipc/filesystem/access/filesystem-auth'
import { resolveRuntimeAuthorizedPath } from '@main/runtime/files/chat-scratch-file-root'
import { beginWatcherInstall } from '@main/workspaces/removal/watcher-removal-gate'
import {
  closeFileExplorerWatcherInWatcherProcess,
  watchFileExplorerInWatcherProcess
} from '@main/runtime/files/watch/file-watcher-host'
import { subscribeViaRuntimeWatcherProcess } from '@main/ipc/filesystem/watcher-process/parcel-watcher-process'
import type { WatcherProcessSubscription } from '@main/ipc/filesystem/watcher-process/parcel-watcher-process-subscription'
import { isWatcherProcessFailure } from '@main/ipc/filesystem/watcher-process/parcel-watcher-process-failure'
import {
  awaitRustSidecarProbe,
  isRustSidecarDisabledAfterFailure
} from '@main/ipc/filesystem/watcher-process/child-lifecycle/rust-sidecar-discovery'
import { WindowsRuntimeWatchPool } from '@main/runtime/files/watch/windows-runtime-watch-pool'

type RuntimeFileWatchHost = Pick<
  RuntimeFileCommandHost,
  'getRuntimeId' | 'requireStore' | 'resolveRuntimeFileTarget'
>

export class RuntimeFileWatches {
  private readonly windowsWatches = new WindowsRuntimeWatchPool()

  constructor(private readonly host: RuntimeFileWatchHost) {}

  async readFileExplorerDir(
    worktreeSelector: string,
    relativePath: string,
    options: { followSymlinks?: boolean } = {}
  ): Promise<DirEntry[]> {
    const target = await resolveFileExplorerPath(this.host, worktreeSelector, relativePath)
    return sortDirEntries(
      await requireRuntimeFileProvider(target, this.host).readDir(target.path, options)
    )
  }

  async watchFileExplorer(
    worktreeSelector: string,
    callback: (events: FsChangeEvent[]) => void,
    onTerminalError: (error: Error) => void = () => undefined,
    signal?: AbortSignal
  ): Promise<() => Promise<void>> {
    const target = await resolveFileExplorerPath(this.host, worktreeSelector, '')
    const sshTargetId = runtimeFileSshTargetId(target)
    const open = async (): Promise<{
      unsubscribe: () => Promise<void>
      rootPaths: string[]
    }> => {
      const finishInstall = beginWatcherInstall(target.path, sshTargetId)
      try {
        requireLocalRuntimeFileRoute(target)
        const rootPath = await resolveRuntimeAuthorizedPath(target.path, this.host.requireStore())
        const rootStats = await stat(rootPath)
        if (!rootStats.isDirectory()) {
          throw new Error('not_a_directory')
        }
        const dispose = await watchFileExplorerInWatcherProcess(
          rootPath,
          callback,
          onTerminalError,
          signal,
          process.platform === 'win32' ? this.subscribeWindowsRoot : undefined
        )
        return { unsubscribe: dispose, rootPaths: [target.path, rootPath] }
      } finally {
        finishInstall()
      }
    }
    let recovering = false
    const openInitial = async (): ReturnType<typeof open> => {
      for (;;) {
        signal?.throwIfAborted()
        try {
          return await open()
        } catch (error) {
          if (sshTargetId || isWslUncPath(target.path) || !isUnavailablePathError(error)) {
            throw error
          }
        }
        recovering = true
        let stopWaiting: (() => void) | undefined
        try {
          await waitForPromiseWithSignal(
            new Promise<void>((ready) => {
              stopWaiting = watchForPathAvailability(target.path, ready, (s) => s.isDirectory())
            }),
            signal
          )
        } finally {
          stopWaiting?.()
        }
      }
    }
    const initial = await openInitial()
    if (recovering) {
      callback([{ kind: 'overflow', absolutePath: target.path }])
    }
    return registerRuntimeFileWatcherRelease(
      this.host.getRuntimeId(),
      sshTargetId,
      initial.rootPaths,
      initial.unsubscribe,
      async () => (await open()).unsubscribe,
      onTerminalError
    )
  }

  private readonly subscribeWindowsRoot: typeof subscribeViaRuntimeWatcherProcess = async (
    rootPath,
    callback,
    options,
    hooks = {}
  ) => {
    const subscribeInProcess = async (): Promise<WatcherProcessSubscription> => ({
      unsubscribe: await this.windowsWatches.watch(
        rootPath,
        () => hooks.onOverflow?.(),
        (error) => hooks.onTerminalError?.(error),
        hooks.signal
      )
    })
    if (!(await awaitRustSidecarProbe())) {
      return subscribeInProcess()
    }

    let closing = false
    let child: WatcherProcessSubscription | undefined
    let fallback: Promise<WatcherProcessSubscription | undefined> | undefined
    try {
      child = await subscribeViaRuntimeWatcherProcess(rootPath, callback, options, {
        ...hooks,
        onInterruption: () => {
          hooks.onInterruption?.()
          if (!child || closing || fallback || !isRustSidecarDisabledAfterFailure()) {
            return
          }
          fallback = child.unsubscribe().then(async () => {
            if (!closing) {
              const subscription = await subscribeInProcess()
              hooks.onOverflow?.()
              return subscription
            }
            return undefined
          })
          void fallback.catch(async (error: unknown) => {
            if (isWatcherProcessFailure(error)) {
              await error.physicalExit
            }
            if (!closing) {
              hooks.onTerminalError?.(error instanceof Error ? error : new Error(String(error)))
            }
          })
        },
        onTerminalError: (error) => {
          if (!fallback) {
            hooks.onTerminalError?.(error)
          }
        }
      })
    } catch (error) {
      if (
        !isRustSidecarDisabledAfterFailure() ||
        (isWatcherProcessFailure(error) &&
          (error.physicalExit || error.code === 'supervisor_disposed'))
      ) {
        throw error
      }
      return subscribeInProcess()
    }
    if (isRustSidecarDisabledAfterFailure()) {
      await child.unsubscribe()
      const subscription = await subscribeInProcess()
      hooks.onOverflow?.()
      return subscription
    }

    return {
      unsubscribe: async () => {
        closing = true
        const subscription = fallback ? await fallback : child
        await subscription?.unsubscribe()
      }
    }
  }

  async closeFileExplorerWatchersForPath(rootPath: string, connectionId?: string): Promise<void> {
    const leases = getRuntimeFileWatcherLeases(this.host.getRuntimeId(), connectionId, rootPath)
    if (leases) {
      await Promise.all(Array.from(leases, (lease) => lease.suspend()))
    }
    if (!connectionId) {
      const resolvedRootPath = await resolveAuthorizedPath(
        rootPath,
        this.host.requireStore()
      ).catch((error: unknown) => {
        if (!isPathOutsideAllowedDirectoriesError(error)) {
          throw error
        }
        return resolve(rootPath)
      })
      await closeFileExplorerWatcherInWatcherProcess(resolvedRootPath)
    }
  }

  async restoreFileExplorerWatchersAfterFailedRemoval(
    rootPath: string,
    connectionId?: string
  ): Promise<void> {
    const leases = getRuntimeFileWatcherLeases(this.host.getRuntimeId(), connectionId, rootPath)
    if (leases) {
      await Promise.all(Array.from(leases, (lease) => lease.resume()))
    }
  }

  forgetFileExplorerWatchersAfterRemoval(rootPath: string, connectionId?: string): void {
    const leases = getRuntimeFileWatcherLeases(this.host.getRuntimeId(), connectionId, rootPath)
    if (leases) {
      for (const lease of Array.from(leases)) {
        lease.forget()
      }
    }
  }
}
