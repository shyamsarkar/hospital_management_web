/// <reference types="vite/client" />

interface ImportMetaEnv {
  readonly VITE_API_BASE_URL?: string;
  readonly VITE_APP_ENV?: string;
  readonly VITE_ENABLE_SYNTHETIC_FIXTURES?: string;
}

interface ImportMeta {
  readonly env: ImportMetaEnv;
}
