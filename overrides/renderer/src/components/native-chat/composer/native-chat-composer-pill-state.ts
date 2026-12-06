import { createContext, useContext } from 'react'
import type { RuntimeClientTarget } from '@shared/remote-runtime/host-catalog/runtime-client-target'

export type NativeChatComposerPillState = Readonly<{
  conversationStarted: boolean
  accountHost: RuntimeClientTarget | null
}>

const NO_PILL_STATE: NativeChatComposerPillState = {
  conversationStarted: false,
  accountHost: null
}

export const NativeChatComposerPillContext =
  createContext<NativeChatComposerPillState>(NO_PILL_STATE)

export function useNativeChatComposerPillState(): NativeChatComposerPillState {
  return useContext(NativeChatComposerPillContext)
}
