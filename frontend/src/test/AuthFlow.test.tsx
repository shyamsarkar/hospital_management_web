import { AxiosError, AxiosHeaders } from "axios";
import { screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { apiClient, clearApiClientContext } from "@/api/client";
import { createQueryClient } from "@/api/queryClient";
import { createHospitalScopedKey } from "@/api/queryKeys";
import type { CurrentIdentity } from "@/api/types";
import { AppRouteDefinitions } from "@/app/router/AppRouter";
import { PERMISSION_CODES } from "@/lib/permissions";
import {
  createTestIdentity,
  renderWithProviders,
  TEST_HOSPITAL_INACTIVE,
  TEST_HOSPITAL_NORTH,
  TEST_HOSPITAL_SOUTH,
} from "./testUtils";

function makeAxiosError(status: number, code?: string, message?: string) {
  return new AxiosError("Request failed", "ERR_BAD_RESPONSE", undefined, undefined, {
    status,
    statusText: "",
    headers: new AxiosHeaders(),
    config: { headers: new AxiosHeaders() },
    data: code || message ? { error: { code, message } } : undefined,
  });
}

function multiHospitalIdentity(selected: "north" | "south" | null): CurrentIdentity {
  const northMembership = {
    hospital: { id: TEST_HOSPITAL_NORTH.id, name: TEST_HOSPITAL_NORTH.name, status: "active" as const },
    role: TEST_HOSPITAL_NORTH.role!,
    status: "active" as const,
    permissions: [
      PERMISSION_CODES.hospitalsRead,
      PERMISSION_CODES.devicesRead,
      PERMISSION_CODES.usersRead,
      PERMISSION_CODES.reportsRead,
    ],
  };
  const southMembership = {
    hospital: { id: TEST_HOSPITAL_SOUTH.id, name: TEST_HOSPITAL_SOUTH.name, status: "active" as const },
    role: TEST_HOSPITAL_SOUTH.role!,
    status: "active" as const,
    permissions: [PERMISSION_CODES.reportsRead],
  };

  const hospital =
    selected === "north"
      ? northMembership.hospital
      : selected === "south"
        ? southMembership.hospital
        : null;
  const permissions =
    selected === "north"
      ? northMembership.permissions
      : selected === "south"
        ? southMembership.permissions
        : [];

  return {
    user: { id: "user-multi", email: "multi@example.test", global_role: "none" },
    hospital,
    memberships: [northMembership, southMembership],
    permissions,
    global_permissions: [],
  };
}

function superAdminIdentity(selectedHospitalId: string | null): CurrentIdentity {
  const allPerms = Object.values(PERMISSION_CODES);
  return {
    user: { id: "user-super", email: "super@example.test", global_role: "super_admin" },
    hospital:
      selectedHospitalId === TEST_HOSPITAL_NORTH.id
        ? { id: TEST_HOSPITAL_NORTH.id, name: TEST_HOSPITAL_NORTH.name, status: "active" }
        : null,
    memberships: [],
    permissions: selectedHospitalId ? allPerms : [],
    global_permissions: allPerms,
  };
}

describe("Web authentication & multi-hospital integration (W1)", () => {
  beforeEach(() => {
    clearApiClientContext();
  });

  it("redirects unauthenticated users to login after GET /auth/me 401 and completes login", async () => {
    const user = userEvent.setup();
    const northIdentity = multiHospitalIdentity("north");

    vi.spyOn(apiClient, "get").mockImplementation(async (url) => {
      if (url === "/auth/me") throw makeAxiosError(401, "unauthorized");
      if (url === "/auth/csrf") return { data: { csrf_token: "csrf-123" } };
      if (url === "/hospitals") {
        return { data: { hospitals: [TEST_HOSPITAL_NORTH, TEST_HOSPITAL_SOUTH] } };
      }
      throw new Error(`Unexpected GET ${url}`);
    });
    vi.spyOn(apiClient, "post").mockImplementation(async (url) => {
      if (url === "/auth/login") return { data: northIdentity };
      throw new Error(`Unexpected POST ${url}`);
    });

    renderWithProviders(<AppRouteDefinitions />, {
      initialEntries: ["/devices"],
      useRealAuthProvider: true,
    });

    // Wait for session check to redirect to /login
    expect(await screen.findByRole("heading", { level: 1, name: "Manage Hospital" })).toBeInTheDocument();

    // Client-side validation for empty fields
    await user.click(screen.getByRole("button", { name: /^sign in$/i }));
    expect(await screen.findByText("Email address is required.")).toBeInTheDocument();
    expect(screen.getByText("Password is required.")).toBeInTheDocument();

    // Valid login navigates back to original protected path (/devices)
    await user.type(screen.getByLabelText(/email address/i), "multi@example.test");
    await user.type(screen.getByLabelText(/password/i), "Correct-Horse-42!");
    await user.click(screen.getByRole("button", { name: /^sign in$/i }));

    expect(await screen.findByRole("heading", { level: 1, name: "Devices" })).toBeInTheDocument();
    expect(window.localStorage.length).toBe(0);
    expect(window.sessionStorage.length).toBe(0);
  });

  it("shows safe error messages for invalid credentials and CSRF failure", async () => {
    const user = userEvent.setup();
    let attempt = 0;

    vi.spyOn(apiClient, "get").mockImplementation(async (url) => {
      if (url === "/auth/me") throw makeAxiosError(401);
      if (url === "/auth/csrf") return { data: { csrf_token: `csrf-${attempt}` } };
      throw new Error(`Unexpected GET ${url}`);
    });
    vi.spyOn(apiClient, "post").mockImplementation(async (url) => {
      if (url === "/auth/login") {
        attempt += 1;
        if (attempt === 1) throw makeAxiosError(401, "invalid_credentials");
        throw makeAxiosError(403, "forbidden");
      }
      throw new Error(`Unexpected POST ${url}`);
    });

    renderWithProviders(<AppRouteDefinitions />, {
      initialEntries: ["/login"],
      useRealAuthProvider: true,
    });

    await user.type(await screen.findByLabelText(/email address/i), "bad@example.test");
    await user.type(screen.getByLabelText(/password/i), "wrong-pw");
    await user.click(screen.getByRole("button", { name: /^sign in$/i }));
    expect(await screen.findByText("Email or password is invalid.")).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: /^sign in$/i }));
    expect(await screen.findByText(/csrf protection/i)).toBeInTheDocument();
  });

  it("restores an active session on refresh without flashing login", async () => {
    let resolveMe: (value: { data: CurrentIdentity }) => void;
    const mePromise = new Promise<{ data: CurrentIdentity }>((resolve) => {
      resolveMe = resolve;
    });

    vi.spyOn(apiClient, "get").mockImplementation((url) => {
      if (url === "/auth/me") return mePromise;
      if (url === "/hospitals") {
        return Promise.resolve({ data: { hospitals: [TEST_HOSPITAL_NORTH] } });
      }
      return Promise.reject(new Error(`Unexpected GET ${url}`));
    });

    renderWithProviders(<AppRouteDefinitions />, {
      initialEntries: ["/dashboard"],
      useRealAuthProvider: true,
    });

    expect(screen.getByRole("status")).toBeInTheDocument();
    expect(screen.queryByRole("heading", { level: 1, name: "Manage Hospital" })).not.toBeInTheDocument();

    resolveMe!({ data: createTestIdentity() });

    expect(await screen.findByRole("heading", { level: 1, name: "Dashboard" })).toBeInTheDocument();
  });

  it("shows retryable error state on network failure during session restoration", async () => {
    const user = userEvent.setup();
    let shouldFail = true;

    vi.spyOn(apiClient, "get").mockImplementation(async (url) => {
      if (url === "/auth/me") {
        if (shouldFail) throw new AxiosError("Network Error", "ERR_NETWORK");
        return { data: createTestIdentity() };
      }
      if (url === "/hospitals") return { data: { hospitals: [TEST_HOSPITAL_NORTH] } };
      throw new Error(`Unexpected GET ${url}`);
    });

    renderWithProviders(<AppRouteDefinitions />, {
      initialEntries: ["/dashboard"],
      useRealAuthProvider: true,
    });

    expect(await screen.findByText("Unable to verify session")).toBeInTheDocument();

    shouldFail = false;
    await user.click(screen.getByRole("button", { name: "Try again" }));

    expect(await screen.findByRole("heading", { level: 1, name: "Dashboard" })).toBeInTheDocument();
  });

  it("logs out through Rails and clears cached hospital data", async () => {
    const user = userEvent.setup();
    const qc = createQueryClient();
    const staleKey = createHospitalScopedKey(TEST_HOSPITAL_NORTH.id, "devices");
    qc.setQueryData(staleKey, [{ id: "old-device" }]);

    vi.spyOn(apiClient, "get").mockImplementation(async (url) => {
      if (url === "/auth/me") return { data: createTestIdentity() };
      if (url === "/auth/csrf") return { data: { csrf_token: "csrf-logout" } };
      if (url === "/hospitals") return { data: { hospitals: [TEST_HOSPITAL_NORTH] } };
      throw new Error(`Unexpected GET ${url}`);
    });
    const postSpy = vi.spyOn(apiClient, "post").mockImplementation(async (url) => {
      if (url === "/auth/logout") return { data: { ok: true } };
      throw new Error(`Unexpected POST ${url}`);
    });

    renderWithProviders(<AppRouteDefinitions />, {
      initialEntries: ["/dashboard"],
      useRealAuthProvider: true,
      queryClient: qc,
    });

    expect(await screen.findByRole("heading", { level: 1, name: "Dashboard" })).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Open account menu" }));
    await user.click(screen.getByRole("menuitem", { name: "Sign out" }));

    expect(postSpy).toHaveBeenCalledWith("/auth/logout");
    expect(await screen.findByRole("heading", { level: 1, name: "Manage Hospital" })).toBeInTheDocument();
    expect(qc.getQueryData(staleKey)).toBeUndefined();
  });

  it("switches ordinary multi-hospital user North -> South, updates permissions, and clears old cache", async () => {
    const user = userEvent.setup();
    const qc = createQueryClient();
    const northDevicesKey = createHospitalScopedKey(TEST_HOSPITAL_NORTH.id, "devices");
    qc.setQueryData(northDevicesKey, [{ id: "north-only-device" }]);

    const cancelSpy = vi.spyOn(qc, "cancelQueries");

    vi.spyOn(apiClient, "get").mockImplementation(async (url) => {
      if (url === "/auth/me") return { data: multiHospitalIdentity("north") };
      if (url === "/auth/csrf") return { data: { csrf_token: "csrf-switch" } };
      if (url === "/hospitals") {
        return { data: { hospitals: [TEST_HOSPITAL_NORTH, TEST_HOSPITAL_SOUTH] } };
      }
      throw new Error(`Unexpected GET ${url}`);
    });
    vi.spyOn(apiClient, "post").mockImplementation(async (url, body) => {
      if (url === "/auth/switch_hospital") {
        expect(body).toEqual({ hospital_id: TEST_HOSPITAL_SOUTH.id });
        return { data: multiHospitalIdentity("south") };
      }
      throw new Error(`Unexpected POST ${url}`);
    });

    renderWithProviders(<AppRouteDefinitions />, {
      initialEntries: ["/devices"],
      useRealAuthProvider: true,
      queryClient: qc,
    });

    // North Administrator can access /devices
    expect(await screen.findByRole("heading", { level: 1, name: "Devices" })).toBeInTheDocument();

    // Open hospital switcher in header and switch to South (Staff)
    const switcher = screen.getByLabelText("Hospital context");
    await user.click(switcher);
    const listbox = await screen.findByRole("listbox");
    expect(within(listbox).getByText("Hospital North")).toBeInTheDocument();
    expect(within(listbox).getByText("Hospital South")).toBeInTheDocument();
    expect(within(listbox).queryByText("Global scope")).not.toBeInTheDocument();

    await user.click(within(listbox).getByText("Hospital South"));

    // Permissions updated immediately; South Staff lacks devices.read -> Access denied
    expect(await screen.findByText("Access denied")).toBeInTheDocument();
    // Stale North hospital cache was cancelled and removed so it cannot leak into South
    expect(cancelSpy).toHaveBeenCalledWith({ queryKey: ["hospital"] });
    expect(qc.getQueryData(northDevicesKey)).toBeUndefined();
  });

  it("prompts multi-hospital ordinary users without a selected hospital to pick one", async () => {
    vi.spyOn(apiClient, "get").mockImplementation(async (url) => {
      if (url === "/auth/me") return { data: multiHospitalIdentity(null) };
      if (url === "/hospitals") {
        return { data: { hospitals: [TEST_HOSPITAL_NORTH, TEST_HOSPITAL_SOUTH] } };
      }
      throw new Error(`Unexpected GET ${url}`);
    });

    renderWithProviders(<AppRouteDefinitions />, {
      initialEntries: ["/devices"],
      useRealAuthProvider: true,
    });

    expect(
      await screen.findByRole("heading", { level: 1, name: "Select a hospital to continue" }),
    ).toBeInTheDocument();
  });

  it("supports Super Admin switching to active hospital and back to global scope with inactive disabled", async () => {
    const user = userEvent.setup();
    const qc = createQueryClient();
    const northCacheKey = createHospitalScopedKey(TEST_HOSPITAL_NORTH.id, "reports");

    vi.spyOn(apiClient, "get").mockImplementation(async (url) => {
      if (url === "/auth/me") return { data: superAdminIdentity(null) };
      if (url === "/auth/csrf") return { data: { csrf_token: "csrf-super" } };
      if (url === "/hospitals") {
        return {
          data: {
            hospitals: [TEST_HOSPITAL_NORTH, TEST_HOSPITAL_SOUTH, TEST_HOSPITAL_INACTIVE],
          },
        };
      }
      throw new Error(`Unexpected GET ${url}`);
    });
    const postSpy = vi.spyOn(apiClient, "post").mockImplementation(async (url, body) => {
      if (url === "/auth/switch_hospital") {
        const nextId = (body as { hospital_id: string | null }).hospital_id;
        return { data: superAdminIdentity(nextId) };
      }
      throw new Error(`Unexpected POST ${url}`);
    });

    renderWithProviders(<AppRouteDefinitions />, {
      initialEntries: ["/dashboard"],
      useRealAuthProvider: true,
      queryClient: qc,
    });

    expect(await screen.findByText("Global Scope")).toBeInTheDocument();

    // Open switcher: inactive hospital is shown and disabled
    await user.click(screen.getByLabelText("Hospital context"));
    const listbox1 = await screen.findByRole("listbox");
    const inactiveOption = within(listbox1).getByRole("option", { name: /Hospital Closed/i });
    expect(inactiveOption).toHaveAttribute("aria-disabled", "true");

    // Switch into Hospital North
    await user.click(within(listbox1).getByRole("option", { name: /Hospital North/i }));
    await waitFor(() => {
      expect(postSpy).toHaveBeenCalledWith(
        "/auth/switch_hospital",
        { hospital_id: TEST_HOSPITAL_NORTH.id },
        { headers: { "Content-Type": "application/json" } },
      );
    });

    // Seed hospital cache, then switch back to Global scope and confirm cleared
    qc.setQueryData(northCacheKey, { revenue: 100 });
    await user.click(screen.getByLabelText("Hospital context"));
    const listbox2 = await screen.findByRole("listbox");
    await user.click(within(listbox2).getByRole("option", { name: /Global scope/i }));

    expect(await screen.findByText("Global Scope")).toBeInTheDocument();
    expect(qc.getQueryData(northCacheKey)).toBeUndefined();
  });

  it("prevents stale hospital data from appearing when an old query resolves during a switch", async () => {
    const user = userEvent.setup();
    const qc = createQueryClient();
    const northKey = createHospitalScopedKey(TEST_HOSPITAL_NORTH.id, "devices");

    vi.spyOn(apiClient, "get").mockImplementation(async (url) => {
      if (url === "/auth/me") return { data: multiHospitalIdentity("north") };
      if (url === "/auth/csrf") return { data: { csrf_token: "csrf-race" } };
      if (url === "/hospitals") {
        return { data: { hospitals: [TEST_HOSPITAL_NORTH, TEST_HOSPITAL_SOUTH] } };
      }
      throw new Error(`Unexpected GET ${url}`);
    });

    let resolveSwitch: (value: { data: CurrentIdentity }) => void;
    const switchPromise = new Promise<{ data: CurrentIdentity }>((resolve) => {
      resolveSwitch = resolve;
    });
    vi.spyOn(apiClient, "post").mockImplementation((url) => {
      if (url === "/auth/switch_hospital") return switchPromise;
      return Promise.reject(new Error(`Unexpected POST ${url}`));
    });

    renderWithProviders(<AppRouteDefinitions />, {
      initialEntries: ["/dashboard"],
      useRealAuthProvider: true,
      queryClient: qc,
    });

    expect(await screen.findByRole("heading", { level: 1, name: "Dashboard" })).toBeInTheDocument();
    qc.setQueryData(northKey, [{ id: "stale-north" }]);

    await user.click(screen.getByLabelText("Hospital context"));
    const listbox = await screen.findByRole("listbox");
    await user.click(within(listbox).getByText("Hospital South"));

    // Simulate a late cache write occurring while the switch request is still in flight
    qc.setQueryData(northKey, [{ id: "late-north-response" }]);

    resolveSwitch!({ data: multiHospitalIdentity("south") });

    await waitFor(() => {
      expect(screen.getByText("Staff")).toBeInTheDocument();
    });
    // Cache is wiped AFTER switch resolves before committing the new context
    expect(qc.getQueryData(northKey)).toBeUndefined();
  });
});
