/**
 * Synthetic, non-PHI UI development fixtures for core admin modules.
 *
 * Strict rules:
 * - Clearly labelled synthetic data only — never presented as live backend records.
 * - Uses reserved `.invalid` email domain and generic placeholder names so no
 *   real hospital, patient, or user record is implied.
 * - Strictly separated from `src/api/` and NEVER persisted to browser storage.
 */

import type {
  PermissionCatalogItem,
  PortalRoleRecord,
  PortalUserRecord,
  RegisteredDeviceRecord,
  TenantHospitalRecord,
} from "@/api/contracts";

export const SYNTHETIC_HOSPITALS: readonly TenantHospitalRecord[] = [
  {
    id: "syn-hosp-001",
    code: "DEMO-ALPHA",
    name: "Synthetic Tenant Alpha",
    regionLabel: "Sample Region North",
    contactEmail: "admin-alpha@example.invalid",
    status: "active",
    facilityCount: 3,
    updatedAt: "2026-12-20T09:15:00Z",
  },
  {
    id: "syn-hosp-002",
    code: "DEMO-BETA",
    name: "Synthetic Tenant Beta",
    regionLabel: "Sample Region South",
    contactEmail: "admin-beta@example.invalid",
    status: "active",
    facilityCount: 2,
    updatedAt: "2026-12-19T14:40:00Z",
  },
  {
    id: "syn-hosp-003",
    code: "DEMO-GAMMA",
    name: "Synthetic Tenant Gamma",
    regionLabel: "Sample Region East",
    contactEmail: "admin-gamma@example.invalid",
    status: "inactive",
    facilityCount: 1,
    updatedAt: "2026-12-10T11:05:00Z",
  },
  {
    id: "syn-hosp-004",
    code: "DEMO-DELTA",
    name: "Synthetic Tenant Delta",
    regionLabel: "Sample Region West",
    contactEmail: "admin-delta@example.invalid",
    status: "active",
    facilityCount: 4,
    updatedAt: "2026-12-22T07:50:00Z",
  },
];

/**
 * Illustrative UI-only permission catalogue.
 * Do NOT treat these keys as final Rails permission codes.
 * No clinical permission codes belong in this portal.
 */
export const SYNTHETIC_PERMISSION_CATALOG: readonly PermissionCatalogItem[] = [
  {
    key: "ui_sample.org_view",
    group: "Organization Administration",
    label: "View organization records",
    description: "Inspect hospital/tenant metadata and facility summaries (illustrative).",
  },
  {
    key: "ui_sample.org_manage",
    group: "Organization Administration",
    label: "Manage organization records",
    description: "Edit organization profile and status when permitted by server (illustrative).",
  },
  {
    key: "ui_sample.users_view",
    group: "Users & Memberships",
    label: "View memberships",
    description: "Inspect portal users and hospital membership scope (illustrative).",
  },
  {
    key: "ui_sample.users_manage",
    group: "Users & Memberships",
    label: "Manage memberships",
    description: "Create, update, or deactivate portal memberships (illustrative).",
  },
  {
    key: "ui_sample.roles_view",
    group: "Roles & Permissions",
    label: "View roles catalogue",
    description: "Inspect role definitions and attached permission groups (illustrative).",
  },
  {
    key: "ui_sample.roles_manage",
    group: "Roles & Permissions",
    label: "Manage custom roles",
    description: "Edit custom role definitions once backend mutation APIs exist (illustrative).",
  },
  {
    key: "ui_sample.devices_view",
    group: "Devices & Sync",
    label: "View registered devices",
    description: "Inspect desktop device metadata, sync state, and license status (illustrative).",
  },
  {
    key: "ui_sample.devices_revoke",
    group: "Devices & Sync",
    label: "Revoke devices",
    description: "Request server-confirmed device revocation (illustrative; MFA policy TBD).",
  },
  {
    key: "ui_sample.audit_view",
    group: "Audit & Reports",
    label: "View audit logs",
    description: "Read-only access to approved control-plane audit records (illustrative).",
  },
];

export const SYNTHETIC_ROLES: readonly PortalRoleRecord[] = [
  {
    id: "syn-role-001",
    name: "Tenant Admin (Sample)",
    description: "Illustrative tenant administrator role scoped to assigned organization.",
    isSystemRole: true,
    permissionKeys: [
      "ui_sample.org_view",
      "ui_sample.org_manage",
      "ui_sample.users_view",
      "ui_sample.users_manage",
      "ui_sample.roles_view",
      "ui_sample.devices_view",
      "ui_sample.devices_revoke",
      "ui_sample.audit_view",
    ],
    updatedAt: "2026-12-18T10:00:00Z",
  },
  {
    id: "syn-role-002",
    name: "Staff Coordinator (Sample)",
    description: "Illustrative limited administrative role for viewing and managing memberships.",
    isSystemRole: false,
    permissionKeys: ["ui_sample.org_view", "ui_sample.users_view", "ui_sample.users_manage"],
    updatedAt: "2026-12-15T16:30:00Z",
  },
  {
    id: "syn-role-003",
    name: "Read-Only Auditor (Sample)",
    description: "Illustrative read-only role for reviewing operational status and audit records.",
    isSystemRole: true,
    permissionKeys: [
      "ui_sample.org_view",
      "ui_sample.users_view",
      "ui_sample.devices_view",
      "ui_sample.audit_view",
    ],
    updatedAt: "2026-12-12T08:45:00Z",
  },
];

export const SYNTHETIC_USERS: readonly PortalUserRecord[] = [
  {
    id: "syn-user-001",
    displayName: "Sample Admin User A",
    email: "sample-user-a@example.invalid",
    hospitalId: "syn-hosp-001",
    hospitalName: "Synthetic Tenant Alpha",
    roleId: "syn-role-001",
    roleName: "Tenant Admin (Sample)",
    status: "active",
    lastActiveAt: "2026-12-23T08:20:00Z",
  },
  {
    id: "syn-user-002",
    displayName: "Sample Coordinator B",
    email: "sample-user-b@example.invalid",
    hospitalId: "syn-hosp-002",
    hospitalName: "Synthetic Tenant Beta",
    roleId: "syn-role-002",
    roleName: "Staff Coordinator (Sample)",
    status: "active",
    lastActiveAt: "2026-12-22T15:10:00Z",
  },
  {
    id: "syn-user-003",
    displayName: "Sample Auditor C",
    email: "sample-user-c@example.invalid",
    hospitalId: "syn-hosp-001",
    hospitalName: "Synthetic Tenant Alpha",
    roleId: "syn-role-003",
    roleName: "Read-Only Auditor (Sample)",
    status: "inactive",
    lastActiveAt: "2026-12-01T12:00:00Z",
  },
  {
    id: "syn-user-004",
    displayName: "Sample Admin User D",
    email: "sample-user-d@example.invalid",
    hospitalId: "syn-hosp-004",
    hospitalName: "Synthetic Tenant Delta",
    roleId: "syn-role-001",
    roleName: "Tenant Admin (Sample)",
    status: "active",
    lastActiveAt: null,
  },
];

export const SYNTHETIC_DEVICES: readonly RegisteredDeviceRecord[] = [
  {
    id: "syn-dev-001",
    deviceLabel: "Sample Desk Station 01",
    hospitalId: "syn-hosp-001",
    hospitalName: "Synthetic Tenant Alpha",
    assignedUserLabel: "Sample Admin User A",
    platform: "Linux x64 (Tauri preview)",
    appVersion: "0.0.0-sample",
    deviceEpoch: 3,
    status: "active",
    syncState: "in_sync",
    lastSeenAt: "2026-12-23T16:50:00Z",
    lastSyncedAt: "2026-12-23T16:48:00Z",
    licenseStatus: "valid",
    offlineGraceNote: "Not in an offline grace window (synthetic label).",
  },
  {
    id: "syn-dev-002",
    deviceLabel: "Sample Desk Station 02",
    hospitalId: "syn-hosp-002",
    hospitalName: "Synthetic Tenant Beta",
    assignedUserLabel: "Sample Coordinator B",
    platform: "Windows x64 (Tauri preview)",
    appVersion: "0.0.0-sample",
    deviceEpoch: 2,
    status: "active",
    syncState: "lagging",
    lastSeenAt: "2026-12-21T10:15:00Z",
    lastSyncedAt: "2026-12-20T09:00:00Z",
    licenseStatus: "grace_period",
    offlineGraceNote:
      "Illustrative offline grace window: 48 hours remaining. This is not a live license.",
  },
  {
    id: "syn-dev-003",
    deviceLabel: "Sample Desk Station 03",
    hospitalId: "syn-hosp-003",
    hospitalName: "Synthetic Tenant Gamma",
    assignedUserLabel: "Unassigned",
    platform: "Linux x64 (Tauri preview)",
    appVersion: "0.0.0-sample",
    deviceEpoch: 1,
    status: "revoked",
    syncState: "unknown",
    lastSeenAt: "2026-11-30T11:20:00Z",
    lastSyncedAt: null,
    licenseStatus: "expired",
    offlineGraceNote: "Illustrative offline grace has elapsed. This is not a live license.",
  },
  {
    id: "syn-dev-004",
    deviceLabel: "Sample Desk Station 04",
    hospitalId: "syn-hosp-004",
    hospitalName: "Synthetic Tenant Delta",
    assignedUserLabel: "Sample Admin User D",
    platform: "Linux x64 (Tauri preview)",
    appVersion: "0.0.0-sample",
    deviceEpoch: 4,
    status: "pending",
    syncState: "conflict",
    lastSeenAt: "2026-12-23T12:05:00Z",
    lastSyncedAt: "2026-12-22T22:10:00Z",
    licenseStatus: "unknown",
    offlineGraceNote: "Offline grace has not been reported (synthetic label).",
  },
];
