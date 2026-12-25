import type {
  AuditEventRecord,
  DeviceConnectionState,
  EntityStatus,
  PortalUserRecord,
  RegisteredDeviceRecord,
  SyncOperationRecord,
  TenantHospitalRecord,
} from "@/api/contracts";
import { isIsoInDateRange } from "@/lib/dateRange";

export interface HospitalReportRow {
  hospitalId: string;
  hospitalName: string;
  status: EntityStatus;
  usersInRange: number;
  devicesInRange: number;
  pendingSync: number;
  failedSync: number;
}

export interface UserActivityRow {
  userId: string;
  displayName: string;
  hospitalName: string;
  status: EntityStatus;
  lastActiveAt: string | null;
  controlPlaneEvents: number;
}

export interface DeviceActivityRow {
  deviceId: string;
  deviceLabel: string;
  hospitalName: string;
  connection: DeviceConnectionState;
  operationsInRange: number;
  failedInRange: number;
  lastSeenAt: string | null;
}

export interface ReportSource {
  hospitals: readonly TenantHospitalRecord[];
  users: readonly PortalUserRecord[];
  devices: readonly RegisteredDeviceRecord[];
  operations: readonly SyncOperationRecord[];
  auditEvents: readonly AuditEventRecord[];
  connections: Readonly<Record<string, DeviceConnectionState>>;
  from: string;
  to: string;
}

function inRange(iso: string | null, from: string, to: string): boolean {
  return isIsoInDateRange(iso, from, to);
}

export function buildHospitalReportRows(source: ReportSource): HospitalReportRow[] {
  const ranged = Boolean(source.from || source.to);
  return source.hospitals.flatMap((hospital) => {
    const users = source.users.filter(
      (user) =>
        user.hospitalId === hospital.id && inRange(user.lastActiveAt, source.from, source.to),
    );
    const devices = source.devices.filter(
      (device) =>
        device.hospitalId === hospital.id && inRange(device.lastSeenAt, source.from, source.to),
    );
    const operations = source.operations.filter(
      (operation) =>
        operation.hospitalId === hospital.id &&
        inRange(operation.startedAt, source.from, source.to),
    );
    const hospitalTouched = inRange(hospital.updatedAt, source.from, source.to);
    if (ranged && !hospitalTouched && users.length + devices.length + operations.length === 0) {
      return [];
    }
    return [
      {
        hospitalId: hospital.id,
        hospitalName: hospital.name,
        status: hospital.status,
        usersInRange: users.length,
        devicesInRange: devices.length,
        pendingSync: operations.filter((operation) => operation.status === "pending").length,
        failedSync: operations.filter((operation) => operation.status === "failed").length,
      },
    ];
  });
}

export function buildUserActivityRows(source: ReportSource): UserActivityRow[] {
  const ranged = Boolean(source.from || source.to);
  return source.users.flatMap((user) => {
    const events = source.auditEvents.filter(
      (event) =>
        event.actorLabel === user.displayName && inRange(event.occurredAt, source.from, source.to),
    );
    const active = inRange(user.lastActiveAt, source.from, source.to);
    if (ranged && !active && events.length === 0) {
      return [];
    }
    return [
      {
        userId: user.id,
        displayName: user.displayName,
        hospitalName: user.hospitalName,
        status: user.status,
        lastActiveAt: user.lastActiveAt,
        controlPlaneEvents: events.length,
      },
    ];
  });
}

export function buildDeviceActivityRows(source: ReportSource): DeviceActivityRow[] {
  const ranged = Boolean(source.from || source.to);
  return source.devices.flatMap((device) => {
    const operations = source.operations.filter(
      (operation) =>
        operation.deviceId === device.id && inRange(operation.startedAt, source.from, source.to),
    );
    const seen = inRange(device.lastSeenAt, source.from, source.to);
    if (ranged && !seen && operations.length === 0) {
      return [];
    }
    return [
      {
        deviceId: device.id,
        deviceLabel: device.deviceLabel,
        hospitalName: device.hospitalName,
        connection: source.connections[device.id] ?? "unknown",
        operationsInRange: operations.length,
        failedInRange: operations.filter((operation) => operation.status === "failed").length,
        lastSeenAt: device.lastSeenAt,
      },
    ];
  });
}

export function filterReportRows<T>(
  rows: readonly T[],
  search: string,
  haystack: (row: T) => string,
): T[] {
  const query = search.trim().toLowerCase();
  if (!query) {
    return [...rows];
  }
  return rows.filter((row) => haystack(row).toLowerCase().includes(query));
}
