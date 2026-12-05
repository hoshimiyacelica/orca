import type {
  SidebarChatRow,
  SidebarChatRowPullRequest,
  SidebarRowFields
} from '@/components/sidebar-chats/sidebar-chat-rows'

export type SidebarChatRowLines = Readonly<{
  agent: boolean
  second:
    | Readonly<{
        lead: 'place'
        place: string
        trail: Readonly<{ branch: string | null; folderPath: string | null }>
        pullRequest: SidebarChatRowPullRequest | null
      }>
    | Readonly<{ lead: 'branch'; text: string; pullRequest: SidebarChatRowPullRequest | null }>
    | Readonly<{ lead: 'folder'; text: string; pullRequest: SidebarChatRowPullRequest | null }>
    | Readonly<{ lead: 'none'; pullRequest: SidebarChatRowPullRequest }>
    | null
}>

const PLACE_SEPARATOR = ' · '

export function sidebarChatRowLines(
  row: SidebarChatRow,
  context: Readonly<{
    omitProject: boolean
    underWorktree: boolean
    fields: SidebarRowFields
    compact: boolean
  }>
): SidebarChatRowLines {
  const { fields, underWorktree } = context
  const agent = fields.agent
  if (context.compact) {
    return { agent, second: null }
  }
  const showTrail = fields.branch && !underWorktree
  const branch = showTrail ? row.place.branch : null
  const folderPath = showTrail ? row.place.folderPath : null
  const pullRequest = fields.pr && !underWorktree ? row.pullRequest : null
  const place = fields.location
    ? [context.omitProject ? null : row.place.projectName, row.place.hostName]
        .filter((part): part is string => part !== null)
        .join(PLACE_SEPARATOR)
    : ''
  if (place) {
    return { agent, second: { lead: 'place', place, trail: { branch, folderPath }, pullRequest } }
  }
  if (branch) {
    return { agent, second: { lead: 'branch', text: branch, pullRequest } }
  }
  if (folderPath) {
    return { agent, second: { lead: 'folder', text: folderPath, pullRequest } }
  }
  return { agent, second: pullRequest ? { lead: 'none', pullRequest } : null }
}
