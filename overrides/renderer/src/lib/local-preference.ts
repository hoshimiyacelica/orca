import React from 'react'

const rawByKey = new Map<string, string | null>()
const listenersByKey = new Map<string, Set<() => void>>()

function readRaw(key: string): string | null {
  try {
    return window.localStorage.getItem(key)
  } catch {
    return null
  }
}

function parseRaw<T>(raw: string | null, parse: (raw: unknown) => T | null, fallback: T): T {
  try {
    return raw === null ? fallback : (parse(JSON.parse(raw)) ?? fallback)
  } catch {
    return fallback
  }
}

export function readStored<T>(key: string, parse: (raw: unknown) => T | null, fallback: T): T {
  return parseRaw(readRaw(key), parse, fallback)
}

export function writeStored(key: string, value: unknown): boolean {
  try {
    window.localStorage.setItem(key, JSON.stringify(value))
    return true
  } catch {
    return false
  }
}

function subscribeKey(key: string, listener: () => void): () => void {
  let listeners = listenersByKey.get(key)
  if (!listeners) {
    listeners = new Set()
    listenersByKey.set(key, listeners)
  }
  listeners.add(listener)
  return () => {
    listeners.delete(listener)
  }
}

function snapshotRaw(key: string): string | null {
  if (!rawByKey.has(key)) {
    rawByKey.set(key, readRaw(key))
  }
  return rawByKey.get(key) ?? null
}

export function usePersistedState<T>(
  key: string,
  parse: (raw: unknown) => T | null,
  fallback: T
): readonly [T, (next: T) => void] {
  const subscribe = React.useCallback((listener: () => void) => subscribeKey(key, listener), [key])
  const raw = React.useSyncExternalStore(subscribe, () => snapshotRaw(key))
  const value = React.useMemo(() => parseRaw(raw, parse, fallback), [raw, parse, fallback])
  const update = React.useCallback(
    (next: T) => {
      writeStored(key, next)
      rawByKey.set(key, JSON.stringify(next))
      for (const listener of listenersByKey.get(key) ?? []) {
        listener()
      }
    },
    [key]
  )
  return [value, update]
}
