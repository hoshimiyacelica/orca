import { createContext } from 'react'
import type { TuiAgent } from '@shared/agent-launch/catalog/tui-agent'

export const ModelPickerAgentContext = createContext<TuiAgent | null>(null)
