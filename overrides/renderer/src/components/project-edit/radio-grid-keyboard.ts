import type { KeyboardEvent } from 'react'

type GridStep = number | 'first' | 'last'

export function handleRadioGridKeyDown(
  event: KeyboardEvent<HTMLElement>,
  cellSelector: string,
  options?: Readonly<{ columns?: number; selectOnMove?: boolean }>
): void {
  const columns = options?.columns
  const rowStep = columns ?? 1
  const stepByKey: Readonly<Record<string, GridStep>> = {
    ArrowLeft: -1,
    ArrowUp: -rowStep,
    ArrowRight: 1,
    ArrowDown: rowStep,
    Home: 'first',
    End: 'last'
  }
  const step = stepByKey[event.key]
  if (step === undefined) {
    return
  }
  const cells = Array.from(event.currentTarget.querySelectorAll<HTMLElement>(cellSelector))
  if (cells.length === 0) {
    return
  }
  event.preventDefault()
  const active = document.activeElement
  const currentIndex = Math.max(active instanceof HTMLElement ? cells.indexOf(active) : -1, 0)
  const nextIndex =
    step === 'first'
      ? 0
      : step === 'last'
        ? cells.length - 1
        : columns === undefined
          ? (currentIndex + step + cells.length) % cells.length
          : currentIndex + step
  const next = cells[nextIndex]
  if (!next) {
    return
  }
  next.focus()
  if (options?.selectOnMove !== false) {
    next.click()
  }
}
