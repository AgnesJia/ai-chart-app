<script setup lang="ts">
import { computed, nextTick, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { useRoute } from 'vue-router'
import { streamChat } from '../api/chat'
import UiIcon from '../components/UiIcon.vue'
import { useChatStore } from '../stores/chat'
import type { ChatMessage } from '../types/chat'

const route = useRoute()
const store = useChatStore()

const draft = ref('')
const scroller = ref<HTMLElement | null>(null)
const input = ref<HTMLTextAreaElement | null>(null)
const stickToBottom = ref(true)
let active: { conversationId: string; messageId: string; controller: AbortController } | undefined

const starters = [
  { label: '写一份提纲', prompt: '帮我写一份 5 分钟的项目介绍提纲。' },
  { label: '解释一个概念', prompt: '用生活中的例子解释什么是流式输出。' },
  { label: '整理我的思路', prompt: '我想整理一个还不成熟的想法，你可以先问我几个问题吗？' },
]

const conversationId = computed(() => String(route.params.id || ''))
const conversation = computed(() => store.getById(conversationId.value))
const messages = computed(() => conversation.value?.messages ?? [])
const streaming = computed(() => messages.value.some((item) => item.status === 'streaming'))

watch(
  conversationId,
  async (id) => {
    stop()
    draft.value = ''
    if (id) store.ensureConversation(id)
    await nextTick()
    scrollToBottom()
  },
  { immediate: true },
)

watch(
  () => messages.value.map((item) => `${item.id}:${item.content}:${item.status}`).join('|'),
  async () => {
    if (!stickToBottom.value) return
    await nextTick()
    scrollToBottom()
  },
)

function scrollToBottom() {
  stickToBottom.value = true
  const el = scroller.value
  if (el) el.scrollTop = messages.value.length ? el.scrollHeight : 0
}

function useStarter(prompt: string) {
  draft.value = prompt
  input.value?.focus()
}

function onScroll() {
  const el = scroller.value
  if (!el) return
  stickToBottom.value = el.scrollHeight - el.scrollTop - el.clientHeight < 80
}

async function runStream(messageId: string, retry = false) {
  const id = conversationId.value
  const index = messages.value.findIndex((message) => message.id === messageId)
  if (index < 0) return
  const history = messages.value.slice(0, index)
    .filter((item) => item.status === 'done' && item.content.trim())
    .map(({ role, content }) => ({ role, content }))
  const request = { conversationId: id, messageId, controller: new AbortController() }
  active = request
  try {
    await streamChat(history, {
      retry,
      signal: request.controller.signal,
      onDelta: (text) => {
        if (active === request) store.appendAssistant(id, messageId, text)
      },
    })
    if (active === request) store.setMessageStatus(id, messageId, 'done')
  } catch {
    if (active === request) store.setMessageStatus(id, messageId, 'error')
  } finally {
    if (active === request) active = undefined
  }
}

async function send() {
  const content = draft.value.trim()
  if (!content || streaming.value) return
  stickToBottom.value = true
  store.addUserMessage(conversationId.value, content)
  draft.value = ''
  const assistant = store.addAssistantMessage(conversationId.value)
  await runStream(assistant.id)
}

function stop() {
  if (!active) return
  const { conversationId: id, messageId, controller } = active
  active = undefined
  controller.abort()
  store.setMessageStatus(id, messageId, 'stopped')
}

async function retry(message: ChatMessage) {
  if (streaming.value) return
  if (!store.prepareRetry(conversationId.value, message.id)) return
  await runStream(message.id, true)
}

function onKeydown(event: KeyboardEvent) {
  if (event.key === 'Enter' && !event.shiftKey && !event.isComposing) {
    event.preventDefault()
    void send()
  }
}

onMounted(() => {
  scrollToBottom()
  window.addEventListener('pagehide', stop)
})
onBeforeUnmount(() => {
  window.removeEventListener('pagehide', stop)
  stop()
})
</script>

<template>
  <main class="chat-page">
    <header class="chat-header">
      <RouterLink class="icon-button back" to="/" aria-label="返回会话列表" title="返回会话列表"><UiIcon name="left" /></RouterLink>
      <span class="session-icon header-icon"><UiIcon name="chat" /></span>
      <div class="chat-heading">
        <p>当前会话</p>
        <h1 :title="conversation?.title">{{ conversation?.title || '会话' }}</h1>
      </div>
      <p class="chat-status" role="status"><span class="status-dot" :class="{ pulsing: streaming }" />{{ streaming ? '生成中' : '可继续提问' }}</p>
    </header>

    <div class="chat-body">
      <div ref="scroller" class="transcript" role="region" :aria-label="messages.length ? '聊天记录' : '对话提示'" tabindex="0" @scroll="onScroll">
        <div v-if="!messages.length" class="chat-empty">
          <span class="empty-mark"><UiIcon name="mark" /></span>
          <h2>今天想聊点什么？</h2>
          <p>从一个问题开始，或者选个话题试试。</p>
          <div class="starters">
            <button v-for="starter in starters" :key="starter.label" class="button starter" type="button" @click="useStarter(starter.prompt)">
              {{ starter.label }}<UiIcon name="northEast" />
            </button>
          </div>
        </div>

        <div v-else class="message-stack">
          <article v-for="message in messages" :key="message.id" class="message" :class="message.role">
            <span v-if="message.role === 'assistant'" class="message-avatar"><UiIcon name="mark" /></span>
            <div class="bubble" :class="message.status">
              <p class="bubble-role">{{ message.role === 'user' ? '你' : '问屿助手' }}</p>
              <p v-if="message.content" class="bubble-text">{{ message.content }}<span v-if="message.status === 'streaming'" class="stream-caret" /></p>
              <footer v-if="message.role === 'assistant' && message.status !== 'done'" class="bubble-actions">
                <span v-if="message.status === 'streaming' && !message.content">正在组织回复…</span>
                <span v-else-if="message.status === 'stopped'">已停止生成</span>
                <span v-else-if="message.status === 'error'" class="error-text" role="alert">回复生成失败</span>
                <button
                  v-if="message.status === 'error' || message.status === 'stopped'"
                  class="button retry-button"
                  type="button"
                  :disabled="streaming"
                  @click="retry(message)"
                >
                  <UiIcon name="retry" /> 重试
                </button>
              </footer>
            </div>
          </article>
        </div>
      </div>
      <button v-if="messages.length && !stickToBottom" class="icon-button jump-button" type="button" aria-label="跳到最新消息" title="跳到最新消息" @click="scrollToBottom">
        <UiIcon name="down" />
      </button>
    </div>

    <div class="composer-dock">
      <form class="composer" @submit.prevent="send">
        <label class="composer-label" for="chat-input">你的消息</label>
        <textarea id="chat-input" ref="input" v-model="draft" rows="2" placeholder="在这里输入你的问题…" @keydown="onKeydown" />
        <div class="composer-toolbar">
          <p class="keyboard-hint"><kbd>Enter</kbd> 发送 <span>·</span> <kbd>Shift + Enter</kbd> 换行</p>
          <button v-if="streaming" class="button stop-button" type="button" @click="stop"><UiIcon name="stop" /> 停止生成</button>
          <button v-else class="button primary" type="submit" :disabled="!draft.trim()"><UiIcon name="up" /> 发送</button>
        </div>
      </form>
      <p v-if="store.storageUnavailable" class="composer-note error-text" role="status">无法保存到浏览器，刷新后可能丢失本次记录。</p>
    </div>
  </main>
</template>
