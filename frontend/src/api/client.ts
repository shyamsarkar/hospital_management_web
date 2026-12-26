import axios, { type AxiosInstance } from "axios";
import { appConfig } from "@/lib/config";

/**
 * Shared HTTP client configured for the Rails 8 REST control plane.
 *
 * Security invariants:
 * - Cookie-based browser sessions only (`withCredentials: true`).
 * - Never reads or writes auth tokens or CSRF tokens in localStorage/sessionStorage.
 * - `X-Tenant-Id` is ONLY an optional context hint; server validates membership
 *   and derives authority independently.
 * - Never logs request or response bodies, credentials, or CSRF tokens.
 */

let tenantContextHint: string | null = null;
let inMemoryCsrfToken: string | null = null;
let csrfTokenProvider: (() => string | null) | null = () => inMemoryCsrfToken;

/**
 * Sets an in-memory tenant context hint for `X-Tenant-Id`.
 * This value is NEVER authorization authority and is cleared on session reset.
 */
export function setTenantContextHint(tenantId: string | null): void {
  tenantContextHint = tenantId && tenantId.trim().length > 0 ? tenantId.trim() : null;
}

/**
 * Stores the current Rails CSRF token in module memory only.
 * Never persisted to browser storage and never logged.
 */
export function setCsrfToken(token: string | null): void {
  inMemoryCsrfToken = token && token.trim().length > 0 ? token.trim() : null;
}

export function getCsrfToken(): string | null {
  return inMemoryCsrfToken;
}

/**
 * Registers a custom CSRF token provider (defaults to the in-memory token).
 */
export function registerCsrfTokenProvider(provider: (() => string | null) | null): void {
  csrfTokenProvider = provider ?? (() => inMemoryCsrfToken);
}

/**
 * Clears in-memory client context hints and CSRF tokens (call on logout or 401 expiry).
 */
export function clearApiClientContext(): void {
  tenantContextHint = null;
  inMemoryCsrfToken = null;
}

const UNSAFE_METHODS = new Set(["post", "put", "patch", "delete"]);

export function createApiClient(): AxiosInstance {
  const client = axios.create({
    baseURL: appConfig.apiBaseUrl,
    withCredentials: true,
    timeout: 15_000,
    headers: {
      Accept: "application/json",
    },
  });

  client.interceptors.request.use((config) => {
    if (tenantContextHint) {
      config.headers.set("X-Tenant-Id", tenantContextHint);
    }

    const method = config.method?.toLowerCase() ?? "";
    if (UNSAFE_METHODS.has(method) && csrfTokenProvider) {
      const csrfToken = csrfTokenProvider();
      if (csrfToken) {
        config.headers.set("X-CSRF-Token", csrfToken);
      }
    }

    return config;
  });

  return client;
}

export const apiClient = createApiClient();
