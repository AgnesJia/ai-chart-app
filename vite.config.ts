import vue from '@vitejs/plugin-vue'
import { defineConfig, loadEnv, type Connect, type Plugin } from 'vite'
import { chatRoute, handleMockChat } from './server/mock-sse.ts'

function localChat(): Plugin {
  const middleware: Connect.NextHandleFunction = (req, res, next) => {
    if (req.url?.split('?')[0] !== chatRoute) return next()
    void handleMockChat(req, res)
  }
  return {
    name: 'local-chat',
    configureServer(server) { server.middlewares.use(middleware) },
    configurePreviewServer(server) { server.middlewares.use(middleware) },
  }
}

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), '')
  const target = env.CHAT_PROXY_TARGET?.trim()
  const proxy = target ? { [chatRoute]: { target, changeOrigin: true } } : undefined

  return {
    plugins: target ? [vue()] : [vue(), localChat()],
    server: {
      host: target ? '127.0.0.1' : true,
      port: 5173,
      proxy,
    },
    preview: { proxy },
  }
})
