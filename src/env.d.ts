/// <reference types="vite/client" />

interface ImportMetaEnv {
  readonly VITE_CHAT_PATH: string
}

interface ImportMeta {
  readonly env: ImportMetaEnv
}
