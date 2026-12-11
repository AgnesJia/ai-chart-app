import { createRouter, createWebHistory } from 'vue-router'
import ChatList from './views/ChatList.vue'
import ChatPage from './views/ChatPage.vue'

export const router = createRouter({
  history: createWebHistory(),
  routes: [
    { path: '/', name: 'list', component: ChatList },
    { path: '/chat/:id', name: 'chat', component: ChatPage },
  ],
})
