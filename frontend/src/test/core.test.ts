import { AxiosError, AxiosHeaders } from "axios";
import { describe, expect, it } from "vitest";
import { createApiClient } from "@/api/client";
import { mapApiError } from "@/api/errors";
import { formatPaiseToInr, formatTimestamp } from "@/lib/formatters";
import { createEmptyPermissionSet, hasAllPermissions, hasPermission } from "@/lib/permissions";

describe("Core utilities", () => {
  it("formats integer paise to INR without floating-point errors", () => {
    expect(formatPaiseToInr(0)).toBe("₹0.00");
    expect(formatPaiseToInr(505)).toBe("₹5.05");
    expect(formatPaiseToInr(123456789)).toBe("₹12,34,567.89");
    expect(formatPaiseToInr(-25099)).toBe("-₹250.99");
    expect(() => formatPaiseToInr(12.34)).toThrow();
  });

  it("formats valid ISO timestamps and guards invalid values", () => {
    expect(formatTimestamp("2026-12-23T10:30:00Z", "UTC")).toContain("2026");
    expect(formatTimestamp("not-a-date")).toBe("Invalid timestamp");
  });

  it("maps HTTP status codes into normalized API errors safely", () => {
    const makeError = (status: number, data?: unknown) =>
      new AxiosError("Request failed", "ERR_BAD_RESPONSE", undefined, undefined, {
        status,
        statusText: "",
        headers: new AxiosHeaders({ "x-request-id": "req-abc" }),
        config: { headers: new AxiosHeaders() },
        data,
      });

    expect(mapApiError(makeError(401)).kind).toBe("unauthorized");
    expect(mapApiError(makeError(403)).kind).toBe("forbidden");
    expect(mapApiError(makeError(404)).kind).toBe("not_found");
    expect(mapApiError(makeError(409)).kind).toBe("conflict");
    expect(mapApiError(makeError(422, { error: { message: "Invalid input" } })).kind).toBe(
      "validation",
    );
    expect(mapApiError(makeError(429)).kind).toBe("rate_limited");
    expect(mapApiError(makeError(503)).kind).toBe("server");
    expect(mapApiError(makeError(500)).requestId).toBe("req-abc");
  });

  it("configures API client with cookie credentials", () => {
    const client = createApiClient();
    expect(client.defaults.withCredentials).toBe(true);
  });

  it("evaluates UI-only permission helpers accurately", () => {
    const empty = createEmptyPermissionSet();
    expect(hasPermission(empty, "example.read")).toBe(false);
    expect(hasAllPermissions(new Set(["a", "b"]), ["a", "b"])).toBe(true);
    expect(hasAllPermissions(new Set(["a"]), ["a", "b"])).toBe(false);
  });
});
