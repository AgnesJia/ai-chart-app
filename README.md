# AI Chat

基于 Vue 3 + Vite 的 AI 对话页面。包含会话列表、历史消息、SSE 流式回答、停止生成和失败重试。默认使用本地 Mock，不需要账号或密钥。

## 环境要求

- [Bun](https://bun.sh/) 1.4（使用 1.4.5 验证）
- Node.js 22.12+（当前 Vite 脚本使用 Node 运行）
- 现代浏览器（Chrome / Safari / Edge）

包管理使用 Bun，开发与打包使用 Vite。

## 运行方式

```bash
bun install --frozen-lockfile
bun run dev
```

浏览器打开 `http://localhost:5173`。开发服务内置 Mock，无需再开一个终端。手机调试时可使用电脑的同一局域网地址。

本地预览构建（同样内置 Mock）：

```bash
bun run build
bun run preview
```

只启动 Mock SSE（可选，默认监听 `127.0.0.1:8787`）：

```bash
bun run mock
```

## 功能

- 会话列表展示主题和开始时间，可新建、进入、删除会话。
- 会话内容保存在浏览器 `localStorage`。
- AI 回复按 SSE 增量渲染，靠近底部时自动滚动。
- 生成时可停止；离开会话会取消生成。失败或停止后可原地重试对应的问题，不追加用户消息。
- 输入单独的「失败」或 `error` 验证重试：首次请求会返回 500，点「重试」会收到流式回复。
- 默认 Mock 是固定规则，不会调用真实模型。

## 多环境

| 文件 | 用途 |
| --- | --- |
| `.env.development` | 开发环境接口路径，默认使用内置 Mock |
| `.env.production` | 构建期的接口路径，本地预览默认使用内置 Mock |
| `.env.example` | 变量说明 |
| `.env.*.local` | 本机覆盖，已被 git 忽略 |

静态发布 `dist/` 不会带上 Vite 的 Mock。部署时需要让 `/api/chat/completions` 转发到独立 Mock 或真实后端，并将其他页面路由回退到 `index.html`。

## 切换真实接口

1. 自备后端，实现 `POST /api/chat/completions`，接收 `{ messages, stream: true }`。由后端配置 `ARK_API_KEY`、`ARK_MODEL`，在请求中添加 `model` 与 `Authorization: Bearer ...`，再转发到[火山方舟 Chat Completions](https://www.volcengine.com/docs/82379/1494384)。不要把密钥提交到 Git，也不要放在任何 `VITE_` 变量中。
2. 后端将上游 `text/event-stream` 原样流式转发给浏览器，不进行整段缓冲。客户端期待 `data: {"choices":[{"delta":{"content":"…"}}]}` 与 `data: [DONE]`。后端应忽略仅用于 Mock 演示的 `X-Chat-Retry` 头。
3. 本地开发在 `.env.development.local` 设置 `CHAT_PROXY_TARGET=http://127.0.0.1:8788`（替换成你自己的后端地址）后重启 Vite；真实代理模式开发服务默认仅监听本机。预览可在 `.env.production.local` 做同样配置。生产部署在反向代理上配置同源 API 路由，后端负责访问控制及限流。

仓库不包含真实后端，也未使用真实 Key 联调。若曾按旧说明把真实密钥交给浏览器，请撤销并轮换。

## 目录结构

```text
ai-chat-app/
├── server/                 # Mock SSE 处理器与独立启动入口
├── src/api/chat.ts         # 流式请求
├── src/stores/chat.ts      # 会话状态
├── src/views/ChatList.vue  # 会话列表
├── src/views/ChatPage.vue  # 对话页
├── src/App.vue             # PC 侧栏 / H5 单栏
└── .env.*                  # 多环境配置
```

## AI 开发记录

本项目由 AI 辅助完成，过程记录见 [AI_DEV_LOG.md](./AI_DEV_LOG.md)。
