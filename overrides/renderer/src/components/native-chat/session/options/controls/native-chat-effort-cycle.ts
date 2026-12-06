export function nextEffortLevel(
  levels: readonly string[],
  current: string | undefined
): string | undefined {
  const distinct = [...new Set(levels)]
  if (distinct.length < 2) {
    return undefined
  }
  const index = current === undefined ? -1 : distinct.indexOf(current)
  return distinct[(index + 1) % distinct.length]
}
