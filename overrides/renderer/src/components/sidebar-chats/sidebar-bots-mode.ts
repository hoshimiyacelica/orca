import { useBotsEnabled } from '@/lib/bot-catalog'
import { useSidebarChatPreference } from '@/components/sidebar-chats/sidebar-chats-view-state'

export type SidebarBotsMode = Readonly<{
  available: boolean
  shown: boolean
  setOpen: (open: boolean) => void
}>

export function useSidebarBotsMode(): SidebarBotsMode {
  const available = useBotsEnabled()
  const [open, setOpen] = useSidebarChatPreference('botsOpen')
  return { available, shown: available && open, setOpen }
}
