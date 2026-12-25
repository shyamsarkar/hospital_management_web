/**
 * Typed frontend runtime configuration.
 * Secrets must NEVER be placed in VITE_* variables because Vite bundles them
 * into client-side JavaScript.
 */
export const appConfig = {
  apiBaseUrl: import.meta.env.VITE_API_BASE_URL?.trim() || "/api/v1",
  appEnv: import.meta.env.VITE_APP_ENV?.trim() || "development",
  enableSyntheticFixtures: import.meta.env.VITE_ENABLE_SYNTHETIC_FIXTURES === "true",
} as const;
