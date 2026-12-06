import { useMemo } from 'react'
import {
  nativeChatReaderScrollInputHandlers as upstreamReaderScrollInputHandlers,
  useNativeChatReaderScrollInput as useUpstreamReaderScrollInput,
  type NativeChatReaderScrollInputHandlers
} from '@upstream/components/native-chat/viewport/scroll/native-chat-reader-scroll-input'
import {
  geometryOf,
  readerGestureLeavesEnd,
  type ReaderGesture
} from '@/components/native-chat/viewport/scroll/native-chat-autoscroll'

export {
  NativeChatForwardedGestureContext,
  type NativeChatReaderScrollInputHandlers
} from '@upstream/components/native-chat/viewport/scroll/native-chat-reader-scroll-input'

type ReaderScrollCallbacks = Parameters<typeof upstreamReaderScrollInputHandlers>[0]

const MIDDLE_BUTTON = 1
const AUTOSCROLL_PRESS: ReaderGesture = { kind: 'scrollbar-press' }

function withAutoscrollPress(
  handlers: NativeChatReaderScrollInputHandlers,
  {
    onReaderScroll,
    onLeaveEnd,
    onScrollGesture
  }: Pick<ReaderScrollCallbacks, 'onReaderScroll' | 'onLeaveEnd' | 'onScrollGesture'>
): NativeChatReaderScrollInputHandlers {
  const { onPointerDown } = handlers
  return {
    ...handlers,
    onPointerDown: (event) => {
      if (event.button !== MIDDLE_BUTTON) {
        onPointerDown?.(event)
        return
      }
      onReaderScroll()
      if (readerGestureLeavesEnd(AUTOSCROLL_PRESS, geometryOf(event.currentTarget))) {
        onLeaveEnd()
      } else {
        onScrollGesture(AUTOSCROLL_PRESS)
      }
    }
  }
}

export function nativeChatReaderScrollInputHandlers(
  callbacks: ReaderScrollCallbacks
): NativeChatReaderScrollInputHandlers {
  return withAutoscrollPress(upstreamReaderScrollInputHandlers(callbacks), callbacks)
}

export function useNativeChatReaderScrollInput(
  scrollRef: React.RefObject<HTMLElement | null>,
  callbacks: ReaderScrollCallbacks
): ReturnType<typeof useUpstreamReaderScrollInput> {
  const input = useUpstreamReaderScrollInput(scrollRef, callbacks)
  const { onReaderScroll, onTakeScroll, onLeaveEnd, onScrollGesture } = callbacks
  const scrollerProps = useMemo(
    () =>
      withAutoscrollPress(input.scrollerProps, {
        onReaderScroll: () => {
          onReaderScroll()
          onTakeScroll?.()
        },
        onLeaveEnd,
        onScrollGesture
      }),
    [input.scrollerProps, onReaderScroll, onTakeScroll, onLeaveEnd, onScrollGesture]
  )
  return { ...input, scrollerProps }
}
