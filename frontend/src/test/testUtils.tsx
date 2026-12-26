import type { ReactElement } from "react";
import { render, type RenderOptions } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { QueryClientProvider, type QueryClient } from "@tanstack/react-query";
import { vi } from "vitest";
import {
  AuthContext,
  type AuthContextValue,
  AuthProvider,
} from "@/app/providers/AuthProvider";
import { ThemeProvider, type ThemePreference } from "@/app/providers/ThemeProvider";
import { NotificationProvider } from "@/app/providers/NotificationProvider";
import { createQueryClient } from "@/api/queryClient";
import type { CurrentIdentity, HospitalDirectoryItem } from "@/api/types";
import {
  createEmptyPermissionSet,
  createPermissionSet,
  PERMISSION_CODES,
} from "@/lib/permissions";

export const TEST_HOSPITAL_NORTH: HospitalDirectoryItem = {
  id: "11111111-1111-4111-8111-111111111111",
  name: "Hospital North",
  status: "active",
  selectable: true,
  membership_status: "active",
  role: { id: "aaaa1111-1111-4111-8111-111111111111", code: "administrator", name: "Administrator" },
};

export const TEST_HOSPITAL_SOUTH: HospitalDirectoryItem = {
  id: "22222222-2222-4222-8222-222222222222",
  name: "Hospital South",
  status: "active",
  selectable: true,
  membership_status: "active",
  role: { id: "bbbb2222-2222-4222-8222-222222222222", code: "staff", name: "Staff" },
};

export const TEST_HOSPITAL_INACTIVE: HospitalDirectoryItem = {
  id: "33333333-3333-4333-8333-333333333333",
  name: "Hospital Closed",
  status: "inactive",
  selectable: false,
};

export const TEST_ALL_PORTAL_PERMISSIONS: readonly string[] = Object.values(PERMISSION_CODES);

export function createTestIdentity(overrides: Partial<CurrentIdentity> = {}): CurrentIdentity {
  return {
    user: {
      id: "99999999-9999-4999-8999-999999999999",
      email: "admin@example.test",
      global_role: "none",
    },
    hospital: {
      id: TEST_HOSPITAL_NORTH.id,
      name: TEST_HOSPITAL_NORTH.name,
      status: "active",
    },
    memberships: [
      {
        hospital: {
          id: TEST_HOSPITAL_NORTH.id,
          name: TEST_HOSPITAL_NORTH.name,
          status: "active",
        },
        role: TEST_HOSPITAL_NORTH.role!,
        status: "active",
        permissions: [...TEST_ALL_PORTAL_PERMISSIONS],
      },
    ],
    permissions: [...TEST_ALL_PORTAL_PERMISSIONS],
    global_permissions: [],
    ...overrides,
  };
}

export function createTestAuthValue(overrides: Partial<AuthContextValue> = {}): AuthContextValue {
  const identity =
    overrides.identity !== undefined ? overrides.identity : createTestIdentity();
  const isSuperAdmin =
    overrides.isSuperAdmin ?? identity?.user.global_role === "super_admin";
  const selectedHospital = identity?.hospital ?? null;

  return {
    status: overrides.status ?? (identity ? "authenticated" : "unauthenticated"),
    identity,
    restoreError: null,
    hospitals: [TEST_HOSPITAL_NORTH],
    hospitalsLoading: false,
    hospitalsError: null,
    isSwitchingHospital: false,
    switchError: null,
    isSuperAdmin,
    selectedHospital,
    hospitalPermissions:
      identity && identity.hospital
        ? createPermissionSet(identity.permissions)
        : createEmptyPermissionSet(),
    globalPermissions:
      identity && isSuperAdmin
        ? createPermissionSet(identity.global_permissions)
        : createEmptyPermissionSet(),
    login: vi.fn(async () => identity ?? createTestIdentity()),
    logout: vi.fn(async () => ({ confirmed: true, error: null })),
    switchHospital: vi.fn(async () => true),
    refreshIdentity: vi.fn(async () => identity),
    refreshHospitals: vi.fn(async () => {}),
    retrySessionRestore: vi.fn(async () => {}),
    clearSwitchError: vi.fn(),
    ...overrides,
  };
}

export interface CustomRenderOptions extends Omit<RenderOptions, "wrapper"> {
  initialEntries?: string[];
  initialThemePreference?: ThemePreference;
  authValue?: AuthContextValue;
  useRealAuthProvider?: boolean;
  queryClient?: QueryClient;
}

export function renderWithProviders(
  ui: ReactElement,
  {
    initialEntries = ["/dashboard"],
    initialThemePreference = "light",
    authValue,
    useRealAuthProvider = false,
    queryClient,
    ...renderOptions
  }: CustomRenderOptions = {},
) {
  const testQueryClient = queryClient ?? createQueryClient();
  const resolvedAuth = authValue ?? createTestAuthValue();

  function Wrapper({ children }: { children: React.ReactNode }) {
    return (
      <QueryClientProvider client={testQueryClient}>
        <ThemeProvider initialPreference={initialThemePreference}>
          <NotificationProvider>
            {useRealAuthProvider ? (
              <AuthProvider>
                <MemoryRouter initialEntries={initialEntries}>{children}</MemoryRouter>
              </AuthProvider>
            ) : (
              <AuthContext.Provider value={resolvedAuth}>
                <MemoryRouter initialEntries={initialEntries}>{children}</MemoryRouter>
              </AuthContext.Provider>
            )}
          </NotificationProvider>
        </ThemeProvider>
      </QueryClientProvider>
    );
  }

  return {
    queryClient: testQueryClient,
    authValue: resolvedAuth,
    ...render(ui, { wrapper: Wrapper, ...renderOptions }),
  };
}
