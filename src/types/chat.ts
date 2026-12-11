export type MessageRole = 'user' | 'assistant'

export type MessageStatus = 'done' | 'streaming' | 'stopped' | 'error'

export interface ChatMessage {
  id: string
  role: MessageRole
  content: string
  status: MessageStatus
  createdAt: number
}

export interface Conversation {
  id: string
  title: string
  createdAt: number
  updatedAt: number
  messages: ChatMessage[]
}

export interface ChatRequestMessage {
  role: MessageRole
  content: string
}
