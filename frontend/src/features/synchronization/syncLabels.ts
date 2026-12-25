import type { StatusTone } from "@/components/StatusBadge";
import type {
  DeviceConnectionState,
  SyncOperationStatus,
  SyncRetryPresentation,
} from "@/api/contracts";
import type { SyncOverallStatus } from "./syncSummary";

export const OVERALL_SYNC_LABEL: Record<
  SyncOverallStatus,
  { label: string; tone: StatusTone; note: string }
> = {
  attention: {
    label: "Attention required",
    tone: "error",
    note: "Failed or conflicting synthetic operations are visible. This is not a live health check.",
  },
  delayed: {
    label: "Delayed",
    tone: "warning",
    note: "Pending, lagging, or disconnected synthetic devices are visible.",
  },
  current: {
    label: "Current",
    tone: "success",
    note: "These synthetic fixtures show no pending or failed operations.",
  },
  no_telemetry: {
    label: "No telemetry",
    tone: "neutral",
    note: "No synchronization records are in this preview. Empty is not a healthy state.",
  },
};

export const CONNECTION_LABEL: Record<DeviceConnectionState, { label: string; tone: StatusTone }> =
  {
    connected: { label: "Connected", tone: "success" },
    disconnected: { label: "Disconnected", tone: "warning" },
    unknown: { label: "Unknown", tone: "neutral" },
  };

export const OPERATION_STATUS_LABEL: Record<
  SyncOperationStatus,
  { label: string; tone: StatusTone }
> = {
  pending: { label: "Pending", tone: "warning" },
  succeeded: { label: "Succeeded", tone: "success" },
  failed: { label: "Failed", tone: "error" },
};

export const RETRY_LABEL: Record<SyncRetryPresentation, string> = {
  not_applicable: "Not applicable",
  not_available: "Retry not available",
  attempt_recorded: "Earlier attempt recorded",
};
