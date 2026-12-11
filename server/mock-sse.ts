import type { IncomingMessage, ServerResponse } from 'node:http'
import { setTimeout as delay } from 'node:timers/promises'

export const chatRoute = '/api/chat/completions'

function jsonError(res: ServerResponse, status: number, message: string) {
  res.writeHead(status, { 'Content-Type': 'application/json; charset=utf-8' })
  res.end(JSON.stringify({ error: { message } }))
}

export async function handleMockChat(req: IncomingMessage, res: ServerResponse) {
  if (req.method !== 'POST') {
    res.setHeader('Allow', 'POST')
    jsonError(res, 405, '请使用 POST 请求')
    return
  }

  const controller = new AbortController()
  const cancel = () => controller.abort()
  res.once('close', cancel)

  try {
    const chunks: Buffer[] = []
    let bytes = 0
    for await (const chunk of req) {
      const buffer = Buffer.from(chunk)
      bytes += buffer.length
      if (bytes > 1024 * 1024) {
        jsonError(res, 413, '消息历史过长')
        return
      }
      chunks.push(buffer)
    }

    const body = JSON.parse(Buffer.concat(chunks).toString('utf8'))
    const question = Array.isArray(body?.messages)
      ? body.messages.findLast((message: { role?: string } | null) => message?.role === 'user')?.content
      : undefined
    if (typeof question !== 'string' || !question.trim()) {
      jsonError(res, 400, '缺少用户问题')
      return
    }
    if (controller.signal.aborted) return

    const demoFailure = question.trim() === '失败' || question.trim().toLowerCase() === 'error'
    if (demoFailure && req.headers['x-chat-retry'] !== '1') {
      jsonError(res, 500, '本轮模拟失败，点击重试即可恢复')
      return
    }

    res.writeHead(200, {
      'Content-Type': 'text/event-stream; charset=utf-8',
      'Cache-Control': 'no-cache, no-transform',
      'X-Accel-Buffering': 'no',
    })
    res.flushHeaders()

    const reply = demoFailure ? '重试成功。' : '收到，这是本地 Mock 的流式回复。'
    const excerpt = Array.from(question).slice(0, 180).join('')
    for (const part of Array.from(`${reply}\n\n你的问题：${excerpt}`)) {
      await delay(28, undefined, { signal: controller.signal })
      res.write(`data: ${JSON.stringify({ choices: [{ delta: { content: part } }] })}\n\n`)
    }
    res.end('data: [DONE]\n\n')
  } catch {
    if (controller.signal.aborted) return
    if (res.headersSent) res.end()
    else jsonError(res, 400, '请求内容无法读取')
  } finally {
    res.off('close', cancel)
  }
}
