import React from 'react'
import { useAppStore } from '@/store'
import {
  USAGE_METER_REFRESH_MS,
  USAGE_METER_TICK_MS,
  type UsageMeterWindowKind
} from '@/components/usage-meter/usage-meter-model'

const ORDER_STORAGE_KEY = 'orca.overrides.usageMeter.order'
const CHIP_WINDOW_STORAGE_KEY = 'orca.overrides.usageMeter.chipWindow'

function readStored<T>(key: string, parse: (raw: unknown) => T | null, fallback: T): T {
  try {
    const raw = window.localStorage.getItem(key)
    return raw === null ? fallback : (parse(JSON.parse(raw)) ?? fallback)
  } catch {
    return fallback
  }
}

function writeStored(key: string, value: unknown): boolean {
  try {
    window.localStorage.setItem(key, JSON.stringify(value))
    return true
  } catch {
    return false
  }
}

function parseOrder(raw: unknown): readonly string[] | null {
  return Array.isArray(raw) && raw.every((item) => typeof item === 'string') ? raw : null
}

function parseWindowKind(raw: unknown): 'session' | 'week' | null {
  return raw === 'session' || raw === 'week' ? raw : null
}

function usePersistedState<T>(
  key: string,
  parse: (raw: unknown) => T | null,
  fallback: T
): readonly [T, (next: T) => void] {
  const [value, setValue] = React.useState(() => readStored(key, parse, fallback))
  const update = React.useCallback(
    (next: T) => {
      setValue(next)
      writeStored(key, next)
    },
    [key]
  )
  return [value, update]
}

const EMPTY_ORDER: readonly string[] = []

export function useUsageMeterOrder(): readonly [
  readonly string[],
  (next: readonly string[]) => void
] {
  return usePersistedState(ORDER_STORAGE_KEY, parseOrder, EMPTY_ORDER)
}

export function useUsageMeterChipWindow(): readonly [
  UsageMeterWindowKind,
  (next: UsageMeterWindowKind) => void
] {
  return usePersistedState<UsageMeterWindowKind>(
    CHIP_WINDOW_STORAGE_KEY,
    parseWindowKind,
    'session'
  )
}

export function useUsageMeterRefresh(panelOpen: boolean): void {
  const refreshRateLimits = useAppStore((s) => s.refreshRateLimits)
  const fetchInactiveClaude = useAppStore((s) => s.fetchInactiveClaudeAccountUsage)
  const fetchInactiveCodex = useAppStore((s) => s.fetchInactiveCodexAccountUsage)
  const lastFetchedAtRef = React.useRef(0)

  React.useEffect(() => {
    lastFetchedAtRef.current = Date.now()
  }, [])

  React.useEffect(() => {
    if (!panelOpen) {
      return
    }
    lastFetchedAtRef.current = Date.now()
    void refreshRateLimits()
    void fetchInactiveClaude()
    void fetchInactiveCodex()
  }, [panelOpen, refreshRateLimits, fetchInactiveClaude, fetchInactiveCodex])

  React.useEffect(() => {
    const timer = window.setInterval(() => {
      const stale = Date.now() - lastFetchedAtRef.current >= USAGE_METER_REFRESH_MS
      if (document.visibilityState === 'visible' && stale) {
        lastFetchedAtRef.current = Date.now()
        void refreshRateLimits()
      }
    }, USAGE_METER_TICK_MS)
    return () => window.clearInterval(timer)
  }, [refreshRateLimits])
}
