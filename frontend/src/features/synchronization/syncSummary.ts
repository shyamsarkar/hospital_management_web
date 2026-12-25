import type {
  DeviceConnectionState,
  RegisteredDeviceRecord,
  SyncHealthState,
  SyncOperationRecord,
  SyncOperationStatus,
} from "@/api/contracts";
import { isDateRangeInvalid, isIsoInDateRange } from "@/lib/dateRange";

export type SyncOverallStatus = "attention" | "delayed" | "current" | "no_telemetry";

export interface DeviceSyncRow {
  id: string;
  deviceLabel: string;
  hospitalId: string;
  hospitalName: string;
  connection: DeviceConnectionState;
  syncState: SyncHealthState;
  lastSeenAt: string | null;
  lastSuccessfulSyncAt: string | null;
  pendingCount: number;
  failedCount: number;
  latestErrorSummary: string | null;
}

export interface SyncSummary {
  overall: SyncOverallStatus;
  connected: number;
  disconnected: number;
  unknownConnection: number;
  pending: number;
  failed: number;
  lastSuccessfulAt: string | null;
}

export interface SyncOperationFilter {
  search: string;
  status: "all" | SyncOperationStatus;
  hospitalId: string;
  deviceId: string;
  from: string;
  to: string;
}

export function buildDeviceSyncRows(
  devices: readonly RegisteredDeviceRecord[],
  operations: readonly SyncOperationRecord[],
  connections: Readonly<Record<string, DeviceConnectionState>>,
): DeviceSyncRow[] {
  return devices.map((device) => {
    const related = operations.filter((operation) => operation.deviceId === device.id);
    const failed = related
      .filter((operation) => operation.status === "failed")
      .slice()
      .sort((left, right) => right.startedAt.localeCompare(left.startedAt));
    const succeeded = related
      .filter((operation) => operation.status === "succeeded" && operation.completedAt)
      .slice()
      .sort((left, right) => (right.completedAt ?? "").localeCompare(left.completedAt ?? ""));

    return {
      id: device.id,
      deviceLabel: device.deviceLabel,
      hospitalId: device.hospitalId,
      hospitalName: device.hospitalName,
      connection: connections[device.id] ?? "unknown",
      syncState: device.syncState,
      lastSeenAt: device.lastSeenAt,
      lastSuccessfulSyncAt: succeeded[0]?.completedAt ?? null,
      pendingCount: related.filter((operation) => operation.status === "pending").length,
      failedCount: failed.length,
      latestErrorSummary: failed[0]?.errorSummary ?? null,
    };
  });
}

export function summarizeSynchronization(
  rows: readonly DeviceSyncRow[],
  operations: readonly SyncOperationRecord[],
): SyncSummary {
  if (rows.length === 0 && operations.length === 0) {
    return {
      overall: "no_telemetry",
      connected: 0,
      disconnected: 0,
      unknownConnection: 0,
      pending: 0,
      failed: 0,
      lastSuccessfulAt: null,
    };
  }

  const pending = operations.filter((operation) => operation.status === "pending").length;
  const failed = operations.filter((operation) => operation.status === "failed").length;
  const successfulTimes = operations
    .filter((operation) => operation.status === "succeeded" && operation.completedAt)
    .map((operation) => operation.completedAt ?? "")
    .sort();

  const hasConflict = rows.some((row) => row.syncState === "conflict");
  const hasDelay =
    pending > 0 ||
    rows.some(
      (row) =>
        row.syncState === "lagging" ||
        row.syncState === "unknown" ||
        row.connection !== "connected",
    );

  let overall: SyncOverallStatus = "current";
  if (failed > 0 || hasConflict) {
    overall = "attention";
  } else if (hasDelay) {
    overall = "delayed";
  }

  return {
    overall,
    connected: rows.filter((row) => row.connection === "connected").length,
    disconnected: rows.filter((row) => row.connection === "disconnected").length,
    unknownConnection: rows.filter((row) => row.connection === "unknown").length,
    pending,
    failed,
    lastSuccessfulAt: successfulTimes.at(-1) ?? null,
  };
}

export function filterSyncOperations(
  operations: readonly SyncOperationRecord[],
  criteria: SyncOperationFilter,
): SyncOperationRecord[] {
  if (isDateRangeInvalid(criteria.from, criteria.to)) {
    return [];
  }

  const query = criteria.search.trim().toLowerCase();
  return operations
    .filter((operation) => {
      if (criteria.status !== "all" && operation.status !== criteria.status) {
        return false;
      }
      if (criteria.hospitalId !== "all" && operation.hospitalId !== criteria.hospitalId) {
        return false;
      }
      if (criteria.deviceId !== "all" && operation.deviceId !== criteria.deviceId) {
        return false;
      }
      if (!isIsoInDateRange(operation.startedAt, criteria.from, criteria.to)) {
        return false;
      }
      if (!query) {
        return true;
      }
      return (
        operation.operationLabel.toLowerCase().includes(query) ||
        operation.deviceLabel.toLowerCase().includes(query) ||
        operation.hospitalName.toLowerCase().includes(query) ||
        (operation.errorSummary ?? "").toLowerCase().includes(query)
      );
    })
    .slice()
    .sort((left, right) => right.startedAt.localeCompare(left.startedAt));
}
