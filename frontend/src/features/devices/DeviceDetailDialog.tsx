import { useId } from "react";
import {
  Alert,
  Button,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  Stack,
  Typography,
} from "@mui/material";
import { DetailFieldList } from "@/components/DetailFieldList";
import { StatusBadge, type StatusTone } from "@/components/StatusBadge";
import { formatTimestamp } from "@/lib/formatters";
import type { DeviceStatus, RegisteredDeviceRecord, SyncHealthState } from "@/api/contracts";

const DEVICE_STATUS_META: Record<DeviceStatus, { label: string; tone: StatusTone }> = {
  active: { label: "Active", tone: "success" },
  pending: { label: "Pending", tone: "warning" },
  revoked: { label: "Revoked", tone: "error" },
};

const SYNC_STATE_META: Record<SyncHealthState, { label: string; tone: StatusTone }> = {
  in_sync: { label: "In sync", tone: "success" },
  lagging: { label: "Lagging", tone: "warning" },
  conflict: { label: "Conflict", tone: "error" },
  unknown: { label: "Unknown", tone: "neutral" },
};

const LICENSE_META: Record<
  RegisteredDeviceRecord["licenseStatus"],
  { label: string; tone: StatusTone }
> = {
  valid: { label: "Valid", tone: "success" },
  grace_period: { label: "Grace period", tone: "warning" },
  expired: { label: "Expired", tone: "error" },
  unknown: { label: "Unknown", tone: "neutral" },
};

export interface DeviceDetailDialogProps {
  device: RegisteredDeviceRecord | null;
  onClose: () => void;
  onRequestRevoke: (device: RegisteredDeviceRecord) => void;
}

export function DeviceDetailDialog({ device, onClose, onRequestRevoke }: DeviceDetailDialogProps) {
  const titleId = useId();

  return (
    <Dialog
      open={Boolean(device)}
      onClose={onClose}
      aria-labelledby={titleId}
      maxWidth="sm"
      fullWidth
    >
      {device ? (
        <>
          <DialogTitle id={titleId}>{device.deviceLabel}</DialogTitle>
          <DialogContent dividers>
            <Stack spacing={2.5}>
              <Alert severity="info" variant="outlined">
                Synthetic device metadata only. Desktop activation and Ed25519 signing remain
                strictly in the Tauri desktop app.
              </Alert>

              <DetailFieldList
                items={[
                  { label: "Synthetic Device ID", value: device.id },
                  { label: "Hospital / Tenant", value: device.hospitalName },
                  { label: "Assigned user", value: device.assignedUserLabel },
                  { label: "Platform", value: device.platform },
                  { label: "App version (sample)", value: device.appVersion },
                  { label: "Device epoch", value: String(device.deviceEpoch) },
                  {
                    label: "Device status",
                    value: (
                      <StatusBadge
                        label={DEVICE_STATUS_META[device.status].label}
                        tone={DEVICE_STATUS_META[device.status].tone}
                      />
                    ),
                  },
                  {
                    label: "Sync state",
                    value: (
                      <StatusBadge
                        label={SYNC_STATE_META[device.syncState].label}
                        tone={SYNC_STATE_META[device.syncState].tone}
                      />
                    ),
                  },
                  {
                    label: "License status",
                    value: (
                      <StatusBadge
                        label={LICENSE_META[device.licenseStatus].label}
                        tone={LICENSE_META[device.licenseStatus].tone}
                      />
                    ),
                  },
                  {
                    label: "Offline grace (synthetic)",
                    value: device.offlineGraceNote,
                    fullWidth: true,
                  },
                  {
                    label: "Last seen (synthetic)",
                    value: device.lastSeenAt ? formatTimestamp(device.lastSeenAt) : "Never",
                  },
                  {
                    label: "Last synced (synthetic)",
                    value: device.lastSyncedAt ? formatTimestamp(device.lastSyncedAt) : "Never",
                    fullWidth: true,
                  },
                ]}
              />

              <Typography variant="caption" color="text.secondary">
                Absence of sync telemetry is never treated as healthy. Real revocation requires
                server confirmation and any backend-required MFA/reauthentication policy.
              </Typography>
            </Stack>
          </DialogContent>
          <DialogActions sx={{ px: 3, py: 2, flexWrap: "wrap", gap: 1 }}>
            {device.status !== "revoked" ? (
              <Button color="error" onClick={() => onRequestRevoke(device)}>
                Revoke (preview)
              </Button>
            ) : null}
            <Button variant="contained" onClick={onClose}>
              Close
            </Button>
          </DialogActions>
        </>
      ) : null}
    </Dialog>
  );
}
