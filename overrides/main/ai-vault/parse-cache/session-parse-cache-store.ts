import type { AiVaultAgent } from '@upstream-shared/ai-vault/contracts/ai-vault-types'
import type {
  PersistedSessionParseCacheEntry,
  SessionParseCacheColdTier,
  SessionParseCacheEntry,
  SessionScopeCwdLookup,
  SessionScopeCwdStamp
} from '@upstream-main/ai-vault/parse-cache/session-parse-cache-store'
import type { SessionSidecarObservation } from '@upstream-main/ai-vault/parse-cache/session-sidecar-stat'

export type {
  PersistedSessionParseCacheEntry,
  SessionParseCacheColdTier,
  SessionParseCacheEntry,
  SessionParseResumePoint,
  SessionScopeCwdLookup,
  SessionScopeCwdRead,
  SessionScopeCwdStamp
} from '@upstream-main/ai-vault/parse-cache/session-parse-cache-store'

const MAX_LISTED_ENTRIES = 1520
export const MAX_UNLISTED_ENTRIES = 1024
export const MAX_RESUME_ENTRIES = 256

const cache = new Map<string, SessionParseCacheEntry>()
const listedPaths = new Set<string>()
const unlistedPaths = new Set<string>()
const resumePaths = new Set<string>()
const coldParserOwners = new Map<string, AiVaultAgent>()
const readScopeCwds = new Map<string, SessionScopeCwdStamp>()
const scopeKnowledge = new Map<string, SessionScopeCwdStamp | 'absent' | 'changed' | 'unresolved'>()
let coldTier: SessionParseCacheColdTier | null = null
let activeScans = 0

export function setSessionParseCacheColdTier(next: SessionParseCacheColdTier | null): void {
  coldTier = next
  coldParserOwners.clear()
  clearSessionScopeCwdKnowledge()
  readScopeCwds.clear()
}

export function clearSessionScopeCwdKnowledge(): void {
  scopeKnowledge.clear()
}

export function resetSessionParseCacheForTests(): void {
  cache.clear()
  listedPaths.clear()
  unlistedPaths.clear()
  resumePaths.clear()
  coldParserOwners.clear()
  readScopeCwds.clear()
  clearSessionScopeCwdKnowledge()
  coldTier = null
}
const SHARED_TRANSCRIPT_AGENTS: ReadonlySet<string> = new Set<AiVaultAgent>(['pi', 'omp'])

export function sessionParseCacheKey(agent: AiVaultAgent, path: string): string {
  if (!SHARED_TRANSCRIPT_AGENTS.has(agent)) {
    return path
  }
  const hot = cache.get(path)
  const owner =
    hot?.agent ??
    coldParserOwners.get(path) ??
    (hot ?? peekSessionParseCacheEntry(path))?.session?.agent
  return owner === undefined || owner === agent ? path : `${path}#${agent}`
}

export function sessionParseCacheTranscriptPath(key: string): string {
  const agent = key.slice(key.lastIndexOf('#') + 1)
  return SHARED_TRANSCRIPT_AGENTS.has(agent) ? key.slice(0, -agent.length - 1) : key
}
export function invalidateSessionParseCacheEntry(path: string): void {
  for (const key of [path, ...[...SHARED_TRANSCRIPT_AGENTS].map((agent) => `${path}#${agent}`)]) {
    unlistedPaths.delete(key)
    resumePaths.delete(key)
    cache.delete(key)
    coldParserOwners.delete(key)
    readScopeCwds.delete(key)
    scopeKnowledge.delete(key)
    coldTier?.deleted(key)
  }
}

export function noteSessionParseCacheListed(path: string): void {
  listedPaths.add(path)
  unlistedPaths.delete(path)
}

export async function withSessionParseCacheScan<T>(scan: () => Promise<T>): Promise<T> {
  activeScans++
  try {
    return await scan()
  } finally {
    activeScans--
    if (activeScans === 0 && coldTier !== null) {
      trimOldestTranscripts(listedPaths, MAX_LISTED_ENTRIES, dropListedRow, MAX_LISTED_ENTRIES)
    }
  }
}

export function getSessionParseCacheEntry(path: string): SessionParseCacheEntry | undefined {
  const entry = cache.get(path)
  if (entry !== undefined || coldTier === null || scopeKnowledge.get(path) === 'unresolved') {
    return entry
  }
  const persisted = coldTier.read(path)
  if (persisted === undefined) {
    return undefined
  }
  const agent = coldParserOwners.get(path)
  const restored: SessionParseCacheEntry = {
    ...persisted,
    resume: null,
    ...(agent === undefined ? {} : { agent })
  }
  placeRow(path, restored)
  return restored
}

export function peekSessionParseCacheEntry(
  path: string
): PersistedSessionParseCacheEntry | undefined {
  return (
    cache.get(path) ??
    (scopeKnowledge.get(path) === 'unresolved' ? undefined : coldTier?.read(path))
  )
}

export function lookupSessionScopeCwds(paths: readonly string[]): void {
  const cold = paths.filter((path) => !cache.has(path))
  const stored =
    coldTier === null || cold.length === 0
      ? { found: new Map<string, SessionScopeCwdLookup>(), parsed: true, read: true }
      : coldTier.readScopeCwds?.(cold)
  for (const path of paths) {
    const row = stored?.found.get(path)
    const parsed = row?.parsed ?? (stored?.parsed ? 'absent' : 'unresolved')
    scopeKnowledge.set(path, cache.has(path) ? 'changed' : parsed)
    const read = row?.read
    if (read && !readScopeCwds.has(path)) {
      readScopeCwds.set(path, read)
    }
  }
}

export function resolveSessionScopeCwd(
  path: string,
  matches: (stamp: SessionScopeCwdStamp) => boolean
): { cwd: string | null } | 'read' | 'parse' {
  const hot = cache.get(path)
  let parsed = hot ? scopeCwdStampOf(hot) : scopeKnowledge.get(path)
  if (parsed === 'changed') {
    const stored = coldTier?.readScopeCwds?.([path]).found.get(path)
    parsed = stored?.parsed ?? 'unresolved'
    scopeKnowledge.set(path, parsed)
    if (stored?.read && !readScopeCwds.has(path)) {
      readScopeCwds.set(path, stored.read)
    }
  }
  if (parsed === undefined || parsed === 'unresolved') {
    scopeKnowledge.set(path, 'unresolved')
    return 'parse'
  }
  for (const stamp of [typeof parsed === 'object' ? parsed : undefined, readScopeCwds.get(path)]) {
    if (stamp && matches(stamp)) {
      return { cwd: stamp.cwd }
    }
  }
  return 'read'
}

export function storeSessionScopeCwd(path: string, stamp: SessionScopeCwdStamp): void {
  readScopeCwds.set(path, stamp)
  coldTier?.storedScopeCwd?.(path, stamp)
}

export function pruneSessionScopeCwds(discoveredPaths: ReadonlySet<string>): void {
  for (const map of [readScopeCwds, scopeKnowledge]) {
    for (const path of map.keys()) {
      if (!discoveredPaths.has(path)) {
        map.delete(path)
      }
    }
  }
}

export function scopeCwdStampOf(entry: PersistedSessionParseCacheEntry): SessionScopeCwdStamp {
  return {
    mtimeMs: entry.mtimeMs,
    sizeBytes: entry.sizeBytes,
    platform: entry.platform,
    cwd: entry.session?.cwd ?? null,
    ...(entry.sidecar === undefined ? {} : { sidecar: entry.sidecar })
  }
}

export function storeSessionParseCacheEntry(path: string, entry: SessionParseCacheEntry): void {
  entry = { ...entry, skippedRecords: entry.resume?.skippedRecords ?? entry.skippedRecords ?? [] }
  coldParserOwners.delete(path)
  if (scopeKnowledge.has(path)) {
    scopeKnowledge.set(path, 'changed')
  }
  const previous = cache.get(path)
  const changed =
    previous === undefined ||
    previous.mtimeMs !== entry.mtimeMs ||
    previous.sizeBytes !== entry.sizeBytes ||
    previous.platform !== entry.platform ||
    previous.session !== entry.session ||
    previous.skippedRecords !== entry.skippedRecords ||
    !sameSidecar(previous.sidecar, entry.sidecar)
  placeRow(path, entry)
  if (changed) {
    coldTier?.stored(path, {
      mtimeMs: entry.mtimeMs,
      sizeBytes: entry.sizeBytes,
      platform: entry.platform,
      session: entry.session,
      skippedRecords: entry.skippedRecords,
      ...(entry.sidecar === undefined ? {} : { sidecar: entry.sidecar })
    })
  }
}

function placeRow(path: string, entry: SessionParseCacheEntry): void {
  cache.delete(path)
  cache.set(path, entry)
  resumePaths.delete(path)
  if (!listedPaths.has(path)) {
    unlistedPaths.add(path)
    trimOldestTranscripts(unlistedPaths, MAX_UNLISTED_ENTRIES, dropRow)
  }
  if (entry.resume !== null && cache.has(path)) {
    resumePaths.add(path)
    trimOldestTranscripts(resumePaths, MAX_RESUME_ENTRIES, dropResumePoint)
  }
}
function trimOldestTranscripts(
  paths: Set<string>,
  max: number,
  drop: (path: string) => void,
  trimTo = max - Math.floor(max / 10)
): void {
  if (paths.size <= max) {
    return
  }
  const oldest = [...paths]
    .sort((left, right) => (cache.get(left)?.mtimeMs ?? 0) - (cache.get(right)?.mtimeMs ?? 0))
    .slice(0, paths.size - trimTo)
  for (const path of oldest) {
    paths.delete(path)
    drop(path)
  }
}

function dropRow(path: string): void {
  resumePaths.delete(path)
  cache.delete(path)
}

function dropListedRow(path: string): void {
  const entry = cache.get(path)
  if (
    entry?.agent &&
    SHARED_TRANSCRIPT_AGENTS.has(entry.agent) &&
    entry.agent !== entry.session?.agent &&
    sessionParseCacheTranscriptPath(path) === path
  ) {
    coldParserOwners.set(path, entry.agent)
  }
  dropRow(path)
}

function dropResumePoint(path: string): void {
  const entry = cache.get(path)
  if (entry?.resume) {
    cache.set(path, { ...entry, resume: null })
  }
}

function sameSidecar(
  left: SessionSidecarObservation | undefined,
  right: SessionSidecarObservation | undefined
): boolean {
  return (
    left === right ||
    (typeof left === 'object' &&
      typeof right === 'object' &&
      left.path === right.path &&
      left.mtimeMs === right.mtimeMs &&
      left.sizeBytes === right.sizeBytes)
  )
}
