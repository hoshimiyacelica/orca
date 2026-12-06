export function opensNewChatFromShortcut(input: {
  activeView: string
  activeWorktreeId: string | null
  activeModal: string | null
  draftOpen: boolean
}): boolean {
  if (input.activeView !== 'terminal' || input.activeModal === 'new-workspace-composer') {
    return false
  }
  return input.draftOpen || input.activeWorktreeId !== null
}
