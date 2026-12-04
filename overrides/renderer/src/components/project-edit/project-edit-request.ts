import { useSyncExternalStore } from 'react'
import type { Repo } from '@shared/repository/repo-types'

let requestedRepo: Repo | null = null
const listeners = new Set<() => void>()

function publish(next: Repo | null): void {
  requestedRepo = next
  for (const listener of listeners) {
    listener()
  }
}

function subscribe(listener: () => void): () => void {
  listeners.add(listener)
  return () => {
    listeners.delete(listener)
  }
}

export function openProjectEdit(repo: Repo): void {
  publish(repo)
}

export function closeProjectEdit(): void {
  publish(null)
}

export function useRequestedProjectEdit(): Repo | null {
  return useSyncExternalStore(subscribe, () => requestedRepo)
}
