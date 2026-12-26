import type { CurrentIdentity } from "@/api/types";

/**
 * UI-only permission helpers mirrored from Rails `Authorization::Permissions::CATALOG`
 * (`backend/app/services/authorization/permissions.rb` and `backend/docs/openapi.yaml`).
 *
 * Security invariant:
 * - Hiding or disabling UI elements is UX only; Rails independently enforces
 *   all authorization and tenant boundaries on every request.
 * - Do NOT invent permission codes that are absent from Rails. (Note: Rails
 *   currently has no `roles.*` permission code in `Permissions::CATALOG`.)
 * - Hospital-scoped `identity.permissions` and global `identity.global_permissions`
 *   are intentionally tracked separately and NEVER merged.
 */

export const PERMISSION_CODES = {
  hospitalsRead: "hospitals.read",
  hospitalsCreate: "hospitals.create",
  hospitalsUpdate: "hospitals.update",
  hospitalsManageStatus: "hospitals.manage_status",
  usersRead: "users.read",
  usersCreate: "users.create",
  usersUpdate: "users.update",
  usersActivate: "users.activate",
  usersDeactivate: "users.deactivate",
  membershipsRead: "memberships.read",
  membershipsCreate: "memberships.create",
  membershipsUpdate: "memberships.update",
  membershipsRevoke: "memberships.revoke",
  devicesRead: "devices.read",
  devicesRegister: "devices.register",
  devicesUpdate: "devices.update",
  devicesRevoke: "devices.revoke",
  synchronizationRead: "synchronization.read",
  synchronizationRetry: "synchronization.retry",
  synchronizationConflictResolution: "synchronization.conflict_resolution",
  reportsRead: "reports.read",
  reportsExport: "reports.export",
  auditLogsRead: "audit_logs.read",
  auditLogsExport: "audit_logs.export",
  settingsRead: "settings.read",
  settingsUpdate: "settings.update",
} as const;

export type KnownPermissionCode = (typeof PERMISSION_CODES)[keyof typeof PERMISSION_CODES];

export type PermissionSet = ReadonlySet<string>;

export function createEmptyPermissionSet(): PermissionSet {
  return new Set<string>();
}

export function createPermissionSet(codes: readonly string[] | undefined): PermissionSet {
  return new Set<string>(codes ?? []);
}

export function hasPermission(permissions: PermissionSet, requiredCode: string): boolean {
  return permissions.has(requiredCode);
}

export function hasAllPermissions(
  permissions: PermissionSet,
  requiredCodes: readonly string[],
): boolean {
  return requiredCodes.every((code) => permissions.has(code));
}

export function isSuperAdmin(identity: CurrentIdentity | null): boolean {
  return identity?.user.global_role === "super_admin";
}

/**
 * Checks permission strictly against the currently selected hospital's
 * permission array (`identity.permissions`). Never consults `global_permissions`.
 */
export function hasHospitalPermission(
  identity: CurrentIdentity | null,
  requiredCode: string,
): boolean {
  if (!identity || !identity.hospital) {
    return false;
  }
  return identity.permissions.includes(requiredCode);
}

/**
 * Checks permission strictly against global Super Admin permissions
 * (`identity.global_permissions`). Never consults hospital-scoped `permissions`.
 */
export function hasGlobalPermission(
  identity: CurrentIdentity | null,
  requiredCode: string,
): boolean {
  if (!identity || !isSuperAdmin(identity)) {
    return false;
  }
  return identity.global_permissions.includes(requiredCode);
}

export interface RouteAccessOptions {
  requiredPermission?: string;
  requireHospital?: boolean;
}

export type RouteAccessResult =
  | { allowed: true; scope: "hospital" | "global" }
  | { allowed: false; reason: "unauthenticated" | "hospital_required" | "forbidden" };

/**
 * Evaluates UI route visibility from the server-supplied `CurrentIdentity`.
 * Keeps hospital-scoped permissions and global Super Admin permissions distinct.
 */
export function evaluateRouteAccess(
  identity: CurrentIdentity | null,
  options: RouteAccessOptions = {},
): RouteAccessResult {
  if (!identity) {
    return { allowed: false, reason: "unauthenticated" };
  }

  const { requiredPermission, requireHospital = false } = options;
  const hasSelectedHospital = identity.hospital !== null;
  const superAdmin = isSuperAdmin(identity);

  if (requireHospital && !hasSelectedHospital && !superAdmin) {
    return { allowed: false, reason: "hospital_required" };
  }

  if (!requiredPermission) {
    return { allowed: true, scope: hasSelectedHospital ? "hospital" : "global" };
  }

  if (hasSelectedHospital) {
    return hasHospitalPermission(identity, requiredPermission)
      ? { allowed: true, scope: "hospital" }
      : { allowed: false, reason: "forbidden" };
  }

  if (superAdmin) {
    return hasGlobalPermission(identity, requiredPermission)
      ? { allowed: true, scope: "global" }
      : { allowed: false, reason: "forbidden" };
  }

  return { allowed: false, reason: "hospital_required" };
}
