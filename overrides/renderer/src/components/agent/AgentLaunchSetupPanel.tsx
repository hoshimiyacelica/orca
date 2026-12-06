import {
  AgentLaunchSetupPanel as UpstreamAgentLaunchSetupPanel,
  type AgentLaunchSetupPanelProps
} from '@upstream/components/agent/AgentLaunchSetupPanel'
import { ModelPickerAgentContext } from '@/components/icons/model-picker-agent-context'

export type { AgentLaunchSetupPanelProps }

export function AgentLaunchSetupPanel(props: AgentLaunchSetupPanelProps): React.JSX.Element {
  return (
    <ModelPickerAgentContext.Provider value={props.entry.agent}>
      <UpstreamAgentLaunchSetupPanel {...props} />
    </ModelPickerAgentContext.Provider>
  )
}
