import type {
  SessionOptionDescriptor,
  SessionOptionValue
} from '@shared/native-chat/input/native-chat-session-options'

export type PendingPick = { id: string; value?: SessionOptionValue }
export const NO_PENDING_PICKS: ReadonlyMap<string, PendingPick> = new Map()

export function withPendingValue(
  descriptor: SessionOptionDescriptor,
  pending: PendingPick | null
): SessionOptionDescriptor {
  if (pending?.id !== descriptor.id) {
    return descriptor
  }
  const { kind } = descriptor
  if (kind.type === 'select' && typeof pending.value === 'string') {
    return {
      ...descriptor,
      valueSource: 'dispatched',
      kind: { ...kind, currentValue: pending.value }
    }
  }
  if (kind.type === 'boolean' && typeof pending.value === 'boolean') {
    return {
      ...descriptor,
      valueSource: 'dispatched',
      kind: { ...kind, currentValue: pending.value }
    }
  }
  return descriptor
}
