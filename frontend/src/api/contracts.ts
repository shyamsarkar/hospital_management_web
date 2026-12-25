/**
 * Unverified control-plane domain & service interface placeholders.
 *
 * IMPORTANT:
 * - No Rails backend or reviewed OpenAPI specification has been verified.
 * - Do NOT invent live endpoint paths or claim these shapes match Rails.
 * - Replace/regenerate these types using `openapi-typescript` once the API
 *   contract approval gate passes.
 */

export type EntityStatus = "active" | "inactive";
export type DeviceStatus = "active" | "pending" | "revoked";
export type SyncHealthState = "in_sync" | "lagging" | "conflict" | "unknown";
export type DeviceConnectionState = "connected" | "disconnected" | "unknown";
export type SyncOperationStatus = "pending" | "succeeded" | "failed";
export type SyncRetryPresentation = "not_applicable" | "not_available" | "attempt_recorded";
export type AuditEventResult = "succeeded" | "denied" | "failed";

/**
 * Portal audit fixtures only model Rails control-plane events.
 * Desktop-originated events are intentionally absent until a verified
 * ingestion contract says they are stored and visible here.
 */
export type AuditEventSource = "rails_control_plane";

export interface TenantHospitalRecord {
  id: string;
  code: string;
  name: string;
  regionLabel: string;
  contactEmail: string;
  status: EntityStatus;
  facilityCount: number;
  updatedAt: string;
}

export interface PortalUserRecord {
  id: string;
  displayName: string;
  email: string;
  hospitalId: string;
  hospitalName: string;
  roleId: string;
  roleName: string;
  status: EntityStatus;
  lastActiveAt: string | null;
}

export interface PermissionCatalogItem {
  /**
   * UI-only illustrative key — NOT an approved Rails permission code.
   * Exact permission codes and grants must come from the Rails contract.
   */
  key: string;
  group: string;
  label: string;
  description: string;
}

export interface PortalRoleRecord {
  id: string;
  name: string;
  description: string;
  isSystemRole: boolean;
  permissionKeys: string[];
  updatedAt: string;
}

export interface RegisteredDeviceRecord {
  id: string;
  deviceLabel: string;
  hospitalId: string;
  hospitalName: string;
  assignedUserLabel: string;
  platform: string;
  appVersion: string;
  deviceEpoch: number;
  status: DeviceStatus;
  syncState: SyncHealthState;
  lastSeenAt: string | null;
  lastSyncedAt: string | null;
  licenseStatus: "valid" | "grace_period" | "expired" | "unknown";
  /** Illustrative offline-grace copy. Not a live license calculation. */
  offlineGraceNote: string;
}

export interface SyncOperationRecord {
  id: string;
  deviceId: string;
  deviceLabel: string;
  hospitalId: string;
  hospitalName: string;
  operationLabel: string;
  status: SyncOperationStatus;
  startedAt: string;
  completedAt: string | null;
  /** Human-readable, non-clinical error copy. Null when the operation succeeded. */
  errorSummary: string | null;
  retryPresentation: SyncRetryPresentation;
}

export interface AuditEventRecord {
  id: string;
  occurredAt: string;
  actorLabel: string;
  hospitalId: string;
  hospitalName: string;
  eventType: string;
  source: AuditEventSource;
  result: AuditEventResult;
  summary: string;
  requestReference: string;
}

/**
 * Unverified service port interfaces — intentionally have NO HTTP implementation
 * until approved OpenAPI contracts and a test environment are available.
 */
export interface HospitalsServicePort {
  readonly status: "unverified_contract";
  list?: () => Promise<TenantHospitalRecord[]>;
}

export interface UsersServicePort {
  readonly status: "unverified_contract";
  list?: () => Promise<PortalUserRecord[]>;
}

export interface RolesServicePort {
  readonly status: "unverified_contract";
  list?: () => Promise<PortalRoleRecord[]>;
}

export interface DevicesServicePort {
  readonly status: "unverified_contract";
  list?: () => Promise<RegisteredDeviceRecord[]>;
}

export interface SynchronizationServicePort {
  readonly status: "unverified_contract";
}

export interface ReportsServicePort {
  readonly status: "unverified_contract";
}

export interface AuditLogsServicePort {
  readonly status: "unverified_contract";
}
