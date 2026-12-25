import axios, { type AxiosInstance } from "axios";
import { appConfig } from "@/lib/config";

/**
 * Shared HTTP client configured for the planned Rails REST control plane.
 *
 * Security invariants:
 * - Cookie-based browser sessions only (`withCredentials: true`).
 * - Never reads or writes auth tokens in localStorage/sessionStorage.
 * - Does NOT invent endpoint paths or fake API responses.
 * - `X-Tenant-Id` is ONLY an optional context hint; server validates membership
 *   and derives authority independently.
 * - Never logs request or response bodies.
 */

let tenantContextHint: string | null = null;
let csrfTokenProvider: (() => string | null) | null = null;

/**
 * Sets an in-memory tenant context hint for `X-Tenant-Id`.
 * This value is NEVER authorization authority and is cleared on session reset.
 */
export function setTenantContextHint(tenantId: string | null): void {
  tenantContextHint = tenantId && tenantId.trim().length > 0 ? tenantId.trim() : null;
}

/**
 * Registers the CSRF token provider once the Rails CSRF contract is approved.
 */
export function registerCsrfTokenProvider(provider: (() => string | null) | null): void {
  csrfTokenProvider = provider;
}

/**
 * Clears in-memory client context hints (call on logout or 401 session expiry).
 */
export function clearApiClientContext(): void {
  tenantContextHint = null;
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
        // Header name must be confirmed against the approved Rails CSRF contract.
        config.headers.set("X-CSRF-Token", csrfToken);
      }
    }

    return config;
  });

  return client;
}

export const apiClient = createApiClient();
