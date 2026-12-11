import { createServer } from 'node:http'
import { chatRoute, handleMockChat } from './mock-sse.ts'

const port = Number(process.env.MOCK_PORT ?? 8787)
createServer((req, res) => {
  if (req.url?.split('?')[0] === chatRoute) void handleMockChat(req, res)
  else res.writeHead(404).end()
}).listen(port, '127.0.0.1', () => {
  console.log(`Mock SSE: http://127.0.0.1:${port}${chatRoute}`)
})
