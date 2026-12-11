import { defineStore } from 'pinia'
import { computed, ref } from 'vue'
import type { ChatMessage, Conversation } from '../types/chat'

const STORAGE_KEY = 'ai-chat-conversations'

function loadConversations(): Conversation[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    if (!raw) return []
    const parsed = JSON.parse(raw) as Conversation[]
    if (!Array.isArray(parsed)) return []
    for (const conversation of parsed) {
      for (const message of conversation.messages) {
        if (message.status === 'streaming') message.status = 'stopped'
      }
    }
    return parsed
  } catch {
    return []
  }
}

function uid(prefix: string) {
  return `${prefix}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 8)}`
}

export const useChatStore = defineStore('chat', () => {
  const conversations = ref<Conversation[]>(loadConversations())
  const storageUnavailable = ref(false)

  function persist() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(conversations.value))
      storageUnavailable.value = false
    } catch {
      storageUnavailable.value = true
    }
  }

  const sorted = computed(() =>
    [...conversations.value].sort((a, b) => b.updatedAt - a.updatedAt),
  )

  function getById(id: string) {
    return conversations.value.find((item) => item.id === id)
  }

  function createConversation(title = '新会话', id = uid('c')) {
    const now = Date.now()
    const conversation: Conversation = {
      id,
      title,
      createdAt: now,
      updatedAt: now,
      messages: [],
    }
    conversations.value.unshift(conversation)
    persist()
    return conversations.value[0]!
  }

  function ensureConversation(id: string) {
    return getById(id) ?? createConversation('新会话', id)
  }

  function touch(conversation: Conversation) {
    conversation.updatedAt = Date.now()
    persist()
  }

  function renameFromFirstMessage(conversation: Conversation, content: string) {
    if (conversation.title !== '新会话') return
    const text = content.replace(/\s+/g, ' ').trim()
    conversation.title = text.slice(0, 24) || '新会话'
  }

  function addUserMessage(conversationId: string, content: string) {
    const conversation = ensureConversation(conversationId)
    const message: ChatMessage = {
      id: uid('m'),
      role: 'user',
      content,
      status: 'done',
      createdAt: Date.now(),
    }
    conversation.messages.push(message)
    renameFromFirstMessage(conversation, content)
    touch(conversation)
    return message
  }

  function addAssistantMessage(conversationId: string) {
    const conversation = ensureConversation(conversationId)
    const message: ChatMessage = {
      id: uid('m'),
      role: 'assistant',
      content: '',
      status: 'streaming',
      createdAt: Date.now(),
    }
    conversation.messages.push(message)
    touch(conversation)
    return message
  }

  function appendAssistant(conversationId: string, messageId: string, chunk: string) {
    const conversation = getById(conversationId)
    const message = conversation?.messages.find((item) => item.id === messageId)
    if (message?.status !== 'streaming') return
    message.content += chunk
  }

  function setMessageStatus(
    conversationId: string,
    messageId: string,
    status: Exclude<ChatMessage['status'], 'streaming'>,
  ) {
    const conversation = getById(conversationId)
    const message = conversation?.messages.find((item) => item.id === messageId)
    if (!conversation || message?.status !== 'streaming') return
    message.status = status
    touch(conversation)
  }

  function prepareRetry(conversationId: string, messageId: string) {
    const conversation = getById(conversationId)
    if (!conversation) return
    const message = conversation.messages.find((item) => item.id === messageId)
    if (message?.role !== 'assistant' || (message.status !== 'error' && message.status !== 'stopped')) return
    message.status = 'streaming'
    message.content = ''
    touch(conversation)
    return message
  }

  function removeConversation(id: string) {
    conversations.value = conversations.value.filter((item) => item.id !== id)
    persist()
  }

  return {
    conversations,
    storageUnavailable,
    sorted,
    getById,
    createConversation,
    ensureConversation,
    addUserMessage,
    addAssistantMessage,
    appendAssistant,
    setMessageStatus,
    prepareRetry,
    removeConversation,
  }
})
