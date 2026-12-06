export type ContextUsageLevel = 'normal' | 'warning' | 'danger'

const WARNING_PERCENT = 75
const DANGER_PERCENT = 90

export function contextUsageLevel(percentage: number): ContextUsageLevel {
  return percentage >= DANGER_PERCENT
    ? 'danger'
    : percentage >= WARNING_PERCENT
      ? 'warning'
      : 'normal'
}
