const backgroundRequests = new Set<string>()

export function markThreadDraftBackgroundLaunch(requestId: string): void {
  backgroundRequests.add(requestId)
}

export function takeThreadDraftBackgroundLaunch(requestId: string | undefined): boolean {
  return requestId !== undefined && backgroundRequests.delete(requestId)
}
