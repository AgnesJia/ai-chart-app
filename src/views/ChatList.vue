<script setup lang="ts">
import { useRouter } from 'vue-router'
import UiIcon from '../components/UiIcon.vue'
import { useChatStore } from '../stores/chat'

const router = useRouter()
const store = useChatStore()

const sessionTime = new Intl.DateTimeFormat('zh-CN', {
  year: 'numeric', month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit',
})

function createChat() {
  const conversation = store.createConversation()
  router.push(`/chat/${conversation.id}`)
}
</script>

<template>
  <main class="list-page">
    <div class="list-content">
      <div class="list-masthead">
        <span class="mobile-brand"><span class="brand-mark"><UiIcon name="mark" /></span> 问屿</span>
        <span class="masthead-label">对话工作台</span>
        <span class="local-label"><span class="status-dot" /> 本机历史</span>
      </div>

      <header class="welcome-banner">
        <div class="welcome-copy">
          <p class="eyebrow"><span /> AI WORKSPACE</p>
          <h1>把想法，聊清楚。</h1>
          <p>随时开聊，或回到上一次的话题。</p>
          <button class="button primary" type="button" @click="createChat"><UiIcon name="plus" /> 新建会话</button>
        </div>
        <svg class="welcome-art" viewBox="0 0 320 250" fill="none" aria-hidden="true">
          <circle cx="182" cy="121" r="99" stroke="currentColor" opacity=".32" stroke-dasharray="3 6" />
          <circle cx="182" cy="121" r="79" stroke="currentColor" opacity=".5" />
          <ellipse cx="182" cy="121" rx="118" ry="46" transform="rotate(-29 182 121)" stroke="currentColor" />
          <ellipse cx="182" cy="121" rx="118" ry="46" transform="rotate(38 182 121)" stroke="currentColor" opacity=".75" />
          <path d="M182 89v64m-32-32h64m-55-23 46 46m0-46-46 46" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" />
          <circle cx="259" cy="64" r="5" fill="currentColor" />
          <circle cx="94" cy="160" r="3" fill="currentColor" />
        </svg>
      </header>

      <section aria-labelledby="history-title">
        <div class="section-heading">
          <h2 id="history-title">会话记录</h2>
          <span>{{ store.sorted.length }} 个会话</span>
        </div>
        <ul v-if="store.sorted.length" class="session-list">
          <li v-for="chat in store.sorted" :key="chat.id" class="session-card">
            <RouterLink :to="`/chat/${chat.id}`" class="session-link">
              <span class="session-icon"><UiIcon name="chat" /></span>
              <span class="session-info">
                <span class="session-title">{{ chat.title }}</span>
                <span class="session-meta">
                  <time :datetime="new Date(chat.createdAt).toISOString()">{{ sessionTime.format(chat.createdAt) }}</time>
                  <span>{{ chat.messages.length }} 条消息</span>
                </span>
              </span>
              <UiIcon class="session-arrow" name="northEast" />
            </RouterLink>
            <button class="icon-button delete-button" type="button" :aria-label="`删除会话：${chat.title}`" title="删除会话" @click="store.removeConversation(chat.id)">
              <UiIcon name="trash" />
            </button>
          </li>
        </ul>

        <div v-else class="history-empty">
          <span class="session-icon"><UiIcon name="chat" /></span>
          <div><h3>还没有会话</h3><p>新建会话后，可以在这里继续之前的对话。</p></div>
        </div>
      </section>
    </div>
  </main>
</template>
