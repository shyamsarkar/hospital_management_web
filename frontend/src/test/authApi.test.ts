import { AxiosError, AxiosHeaders } from "axios";
import { beforeEach, describe, expect, it, vi } from "vitest";
import {
  apiClient,
  clearApiClientContext,
  getCsrfToken,
  setCsrfToken,
  setTenantContextHint,
} from "@/api/client";
import {
  fetchCsrfToken,
  loginWithPassword,
  logoutSession,
  switchHospital,
} from "@/api/authApi";
import { mapApiError } from "@/api/errors";
import { createQueryClient } from "@/api/queryClient";
import {
  clearHospitalScopedQueries,
  createHospitalScopedKey,
  GLOBAL_SCOPE_KEY,
} from "@/api/queryKeys";
import {
  evaluateRouteAccess,
  hasGlobalPermission,
  hasHospitalPermission,
  PERMISSION_CODES,
} from "@/lib/permissions";
import {
  createTestIdentity,
  TEST_HOSPITAL_NORTH,
  TEST_HOSPITAL_SOUTH,
} from "./testUtils";

describe("Authentication API, errors, query keys, and permissions", () => {
  beforeEach(() => {
    clearApiClientContext();
  });

  it("fetches CSRF token into memory only and never touches browser storage", async () => {
    vi.spyOn(apiClient, "get").mockResolvedValueOnce({ data: { csrf_token: "csrf-mem-1" } });

    const token = await fetchCsrfToken();

    expect(token).toBe("csrf-mem-1");
    expect(getCsrfToken()).toBe("csrf-mem-1");
    expect(window.localStorage.length).toBe(0);
    expect(window.sessionStorage.length).toBe(0);
  });

  it("sends fresh CSRF token and client_type=web on login", async () => {
    setCsrfToken("stale-csrf");
    const getSpy = vi
      .spyOn(apiClient, "get")
      .mockResolvedValueOnce({ data: { csrf_token: "fresh-csrf" } });
    const postSpy = vi
      .spyOn(apiClient, "post")
      .mockResolvedValueOnce({ data: createTestIdentity() });

    await loginWithPassword("  user@example.test  ", "Secret-42!");

    expect(getSpy).toHaveBeenCalledWith("/auth/csrf");
    expect(getCsrfToken()).toBe("fresh-csrf");
    expect(postSpy).toHaveBeenCalledWith(
      "/auth/login",
      { email: "user@example.test", password: "Secret-42!", client_type: "web" },
      { headers: { "Content-Type": "application/json" } },
    );
  });

  it("sends exact single-key hospital_id payload for switching and global scope", async () => {
    setCsrfToken("csrf-switch");
    const postSpy = vi
      .spyOn(apiClient, "post")
      .mockResolvedValueOnce({ data: createTestIdentity({ hospital: null, permissions: [] }) })
      .mockResolvedValueOnce({ data: { ok: true } });

    await switchHospital(null);
    await logoutSession();

    expect(postSpy).toHaveBeenNthCalledWith(
      1,
      "/auth/switch_hospital",
      { hospital_id: null },
      { headers: { "Content-Type": "application/json" } },
    );
    expect(postSpy).toHaveBeenNthCalledWith(2, "/auth/logout");
  });

  it("maps 400, invalid_credentials 401, session 401, 403, and 429 safely", () => {
    const makeError = (status: number, data?: unknown) =>
      new AxiosError("Request failed", "ERR_BAD_RESPONSE", undefined, undefined, {
        status,
        statusText: "",
        headers: new AxiosHeaders(),
        config: { headers: new AxiosHeaders() },
        data,
      });

    expect(
      mapApiError(makeError(401, { error: { code: "invalid_credentials" } })).message,
    ).toBe("Email or password is invalid.");
    expect(mapApiError(makeError(401)).message).toContain("session has expired");
    expect(mapApiError(makeError(400, { error: { code: "bad_request" } })).kind).toBe("validation");
    expect(mapApiError(makeError(403)).kind).toBe("forbidden");
    expect(mapApiError(makeError(429)).kind).toBe("rate_limited");
  });

  it("clears hospital-scoped query keys cleanly without affecting auth keys", () => {
    const qc = createQueryClient();
    const northKey = createHospitalScopedKey(TEST_HOSPITAL_NORTH.id, "devices");
    const globalKey = createHospitalScopedKey(null, "summary");
    expect(globalKey).toEqual(["hospital", GLOBAL_SCOPE_KEY, "summary"]);

    qc.setQueryData(northKey, [{ id: "dev-north" }]);
    qc.setQueryData(globalKey, { count: 1 });
    qc.setQueryData(["auth", "me"], { ok: true });

    clearHospitalScopedQueries(qc);

    expect(qc.getQueryData(northKey)).toBeUndefined();
    expect(qc.getQueryData(globalKey)).toBeUndefined();
    expect(qc.getQueryData(["auth", "me"])).toEqual({ ok: true });
  });

  it("keeps hospital-scoped and global Super Admin permissions strictly separate", () => {
    const multiUser = createTestIdentity({
      hospital: { id: TEST_HOSPITAL_SOUTH.id, name: TEST_HOSPITAL_SOUTH.name, status: "active" },
      memberships: [
        {
          hospital: { id: TEST_HOSPITAL_NORTH.id, name: TEST_HOSPITAL_NORTH.name, status: "active" },
          role: TEST_HOSPITAL_NORTH.role!,
          status: "active",
          permissions: [PERMISSION_CODES.hospitalsRead, PERMISSION_CODES.devicesRead],
        },
        {
          hospital: { id: TEST_HOSPITAL_SOUTH.id, name: TEST_HOSPITAL_SOUTH.name, status: "active" },
          role: TEST_HOSPITAL_SOUTH.role!,
          status: "active",
          permissions: [PERMISSION_CODES.reportsRead],
        },
      ],
      permissions: [PERMISSION_CODES.reportsRead],
      global_permissions: [],
    });

    expect(hasHospitalPermission(multiUser, PERMISSION_CODES.reportsRead)).toBe(true);
    expect(hasHospitalPermission(multiUser, PERMISSION_CODES.devicesRead)).toBe(false);
    expect(hasGlobalPermission(multiUser, PERMISSION_CODES.hospitalsRead)).toBe(false);
    expect(
      evaluateRouteAccess(multiUser, {
        requiredPermission: PERMISSION_CODES.devicesRead,
        requireHospital: true,
      }),
    ).toEqual({ allowed: false, reason: "forbidden" });

    const superGlobal = createTestIdentity({
      user: { id: "super-1", email: "super@example.test", global_role: "super_admin" },
      hospital: null,
      memberships: [],
      permissions: [],
      global_permissions: [PERMISSION_CODES.hospitalsRead],
    });

    expect(hasHospitalPermission(superGlobal, PERMISSION_CODES.hospitalsRead)).toBe(false);
    expect(hasGlobalPermission(superGlobal, PERMISSION_CODES.hospitalsRead)).toBe(true);
    expect(
      evaluateRouteAccess(superGlobal, { requiredPermission: PERMISSION_CODES.hospitalsRead }),
    ).toEqual({ allowed: true, scope: "global" });
    expect(
      evaluateRouteAccess(superGlobal, { requiredPermission: PERMISSION_CODES.devicesRead }),
    ).toEqual({ allowed: false, reason: "forbidden" });

    setTenantContextHint(TEST_HOSPITAL_NORTH.id);
    clearApiClientContext();
    expect(getCsrfToken()).toBeNull();
  });
});
