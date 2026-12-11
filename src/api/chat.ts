import type { ChatRequestMessage } from '../types/chat'

export interface StreamHandlers {
  onDelta: (text: string) => void
  signal: AbortSignal
  retry: boolean
}

interface ChatCompletionChunk {
  choices?: Array<{
    delta?: { content?: string }
    finish_reason?: string | null
  }>
  error?: { message?: string }
}

const chatPath = import.meta.env.VITE_CHAT_PATH ?? '/api/chat/completions'

function parseSseBlock(block: string, onDelta: (text: string) => void) {
  const dataLines = block
    .split(/\r?\n/)
    .filter((line) => line.startsWith('data:'))
    .map((line) => line.slice(5).trim())

  if (!dataLines.length) return false
  const data = dataLines.join('\n')
  if (data === '[DONE]') return true

  const payload = JSON.parse(data) as ChatCompletionChunk
  if (payload.error?.message) throw new Error(payload.error.message)
  const text = payload.choices?.[0]?.delta?.content ?? ''
  if (text) onDelta(text)
  return false
}

export async function streamChat(messages: ChatRequestMessage[], handlers: StreamHandlers) {
  const headers: Record<string, string> = { 'Content-Type': 'application/json', Accept: 'text/event-stream' }
  if (handlers.retry) headers['X-Chat-Retry'] = '1'
  const response = await fetch(chatPath, {
    method: 'POST',
    headers,
    body: JSON.stringify({ stream: true, messages }),
    signal: handlers.signal,
  })
  if (!response.ok || !response.body || !response.headers.get('Content-Type')?.includes('text/event-stream')) {
    await response.body?.cancel().catch(() => {})
    throw new Error(`未收到 SSE 响应（HTTP ${response.status}）`)
  }

  const reader = response.body.getReader()
  const decoder = new TextDecoder()
  let buffer = ''

  try {
    while (true) {
      const { value, done } = await reader.read()
      if (done) break
      buffer += decoder.decode(value, { stream: true })
      const blocks = buffer.split(/\r?\n\r?\n/)
      buffer = blocks.pop() ?? ''
      for (const block of blocks) {
        handlers.signal.throwIfAborted()
        if (parseSseBlock(block, handlers.onDelta)) return
      }
    }
    throw new Error('回复尚未结束，连接已断开')
  } finally {
    void reader.cancel().catch(() => {})
    reader.releaseLock()
  }
}
