<script setup lang="ts">
import { computed } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import UiIcon from './components/UiIcon.vue'
import { useChatStore } from './stores/chat'

const route = useRoute()
const router = useRouter()
const store = useChatStore()

const activeId = computed(() => (route.name === 'chat' ? String(route.params.id) : ''))

const sidebarTime = new Intl.DateTimeFormat('zh-CN', { month: '2-digit', day: '2-digit' })

function createChat() {
  const conversation = store.createConversation()
  router.push(`/chat/${conversation.id}`)
}
</script>

<template>
  <div class="shell">
    <aside class="sidebar">
      <RouterLink to="/" class="brand">
        <span class="brand-mark"><UiIcon name="mark" /></span>
        <span><strong>问屿</strong><small>AI CHAT</small></span>
      </RouterLink>

      <button class="side-create" type="button" @click="createChat">
        <UiIcon name="plus" /> 新建会话
      </button>
      <RouterLink to="/" class="side-home">
        <UiIcon name="grid" /> 全部会话
      </RouterLink>

      <div class="side-history">
        <p id="side-history-title" class="side-label">会话记录</p>
        <nav v-if="store.sorted.length" aria-labelledby="side-history-title">
          <RouterLink
            v-for="chat in store.sorted"
            :key="chat.id"
            :to="`/chat/${chat.id}`"
            :class="{ active: chat.id === activeId }"
            :title="chat.title"
          >
            <UiIcon name="chat" />
            <span>{{ chat.title }}</span>
            <time :datetime="new Date(chat.createdAt).toISOString()">{{ sidebarTime.format(chat.createdAt) }}</time>
          </RouterLink>
        </nav>
        <p v-else class="side-empty">暂无会话记录</p>
      </div>

      <footer class="side-footer"><span class="status-dot" /> 历史记录保存在此浏览器</footer>
    </aside>
    <RouterView />
  </div>
</template>
