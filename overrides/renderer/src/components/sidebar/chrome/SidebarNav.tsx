import React from 'react'

export {
  shouldShowMobileButton,
  shouldShowAutomationsButton,
  shouldShowArtifactsButton,
  shouldShowSkillsButton,
  shouldShowAgentDashboardButton
} from '@upstream/components/sidebar/chrome/SidebarNav'

const SidebarNav = React.memo(function SidebarNav(): React.JSX.Element {
  return <div hidden />
})

export default SidebarNav
