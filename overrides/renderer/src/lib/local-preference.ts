import React from 'react'

const valuesByKey = new Map<string, unknown>()
const listenersByKey = new Map<string, Set<() => void>>()

export function readStored<T>(key: string, parse: (raw: unknown) => T | null, fallback: T): T {
  try {
    const raw = window.localStorage.getItem(key)
    return raw === null ? fallback : (parse(JSON.parse(raw)) ?? fallback)
  } catch {
    return fallback
  }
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

export function usePersistedState<T>(
  key: string,
  parse: (raw: unknown) => T | null,
  fallback: T
): readonly [T, (next: T) => void] {
  const subscribe = React.useCallback((listener: () => void) => subscribeKey(key, listener), [key])
  const value = React.useSyncExternalStore(subscribe, () => {
    if (!valuesByKey.has(key)) {
      valuesByKey.set(key, readStored(key, parse, fallback))
    }
    return valuesByKey.get(key) as T
  })
  const update = React.useCallback(
    (next: T) => {
      valuesByKey.set(key, next)
      writeStored(key, next)
      for (const listener of listenersByKey.get(key) ?? []) {
        listener()
      }
    },
    [key]
  )
  return [value, update]
}
