import React from 'react'
import {
  useSidebarChatRowsModel,
  type SidebarChatListModel
} from '@/components/sidebar-chats/use-sidebar-chat-rows'

const SidebarChatRowsContext = React.createContext<SidebarChatListModel | null>(null)

export function SidebarChatRowsProvider({
  children
}: Readonly<{ children: React.ReactNode }>): React.JSX.Element {
  const model = useSidebarChatRowsModel()
  return <SidebarChatRowsContext.Provider value={model}>{children}</SidebarChatRowsContext.Provider>
}

export function useSidebarChatRows(): SidebarChatListModel {
  const model = React.useContext(SidebarChatRowsContext)
  if (!model) {
    throw new Error('useSidebarChatRows must run inside SidebarChatRowsProvider')
  }
  return model
}
