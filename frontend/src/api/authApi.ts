import { apiClient, getCsrfToken, setCsrfToken } from "./client";
import type {
  CsrfResponse,
  CurrentIdentity,
  HospitalListResponse,
  LoginRequest,
  LogoutResponse,
  SwitchHospitalRequest,
} from "./types";

/**
 * Typed client functions for the implemented Rails authentication and
 * hospital-listing endpoints (`backend/docs/openapi.yaml`).
 *
 * Security invariants:
 * - Browser cookie auth only (`withCredentials: true` on `apiClient`).
 * - CSRF tokens are held only in memory and sent via `X-CSRF-Token`.
 * - Never sends extra properties or query params on strict Rails endpoints.
 * - Never logs credentials, cookies, or CSRF tokens.
 */

export async function fetchCsrfToken(): Promise<string> {
  const response = await apiClient.get<CsrfResponse>("/auth/csrf");
  const token = response.data?.csrf_token;
  if (typeof token !== "string" || token.trim().length === 0) {
    throw new Error("Server returned an invalid CSRF response.");
  }
  setCsrfToken(token);
  return token;
}

export async function ensureCsrfToken(): Promise<string> {
  return getCsrfToken() ?? fetchCsrfToken();
}

export async function loginWithPassword(
  email: string,
  password: string,
): Promise<CurrentIdentity> {
  // Always request a fresh CSRF token before login so cookie and header match.
  await fetchCsrfToken();
  const payload: LoginRequest = {
    email: email.trim(),
    password,
    client_type: "web",
  };
  const response = await apiClient.post<CurrentIdentity>("/auth/login", payload, {
    headers: { "Content-Type": "application/json" },
  });
  return response.data;
}

export async function getCurrentIdentity(): Promise<CurrentIdentity> {
  const response = await apiClient.get<CurrentIdentity>("/auth/me");
  return response.data;
}

export async function logoutSession(): Promise<LogoutResponse> {
  await ensureCsrfToken();
  const response = await apiClient.post<LogoutResponse>("/auth/logout");
  return response.data;
}

export async function switchHospital(hospitalId: string | null): Promise<CurrentIdentity> {
  await ensureCsrfToken();
  const payload: SwitchHospitalRequest = { hospital_id: hospitalId };
  const response = await apiClient.post<CurrentIdentity>("/auth/switch_hospital", payload, {
    headers: { "Content-Type": "application/json" },
  });
  return response.data;
}

export async function listHospitals(): Promise<HospitalListResponse> {
  const response = await apiClient.get<HospitalListResponse>("/hospitals");
  return response.data;
}
