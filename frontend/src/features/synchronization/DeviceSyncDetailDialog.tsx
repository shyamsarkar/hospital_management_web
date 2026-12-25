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
import { StatusBadge } from "@/components/StatusBadge";
import { formatTimestamp } from "@/lib/formatters";
import { CONNECTION_LABEL, RETRY_LABEL } from "./syncLabels";
import type { DeviceSyncRow } from "./syncSummary";
import type { SyncOperationRecord } from "@/api/contracts";

export interface DeviceSyncDetailDialogProps {
  row: DeviceSyncRow | null;
  operations: readonly SyncOperationRecord[];
  onClose: () => void;
  onShowInHistory: (deviceId: string) => void;
}

export function DeviceSyncDetailDialog({
  row,
  operations,
  onClose,
  onShowInHistory,
}: DeviceSyncDetailDialogProps) {
  const titleId = useId();
  const related = row
    ? operations
        .filter((operation) => operation.deviceId === row.id)
        .slice()
        .sort((left, right) => right.startedAt.localeCompare(left.startedAt))
    : [];
  const latest = related[0] ?? null;

  return (
    <Dialog open={Boolean(row)} onClose={onClose} aria-labelledby={titleId} maxWidth="sm" fullWidth>
      {row ? (
        <>
          <DialogTitle id={titleId}>{row.deviceLabel}</DialogTitle>
          <DialogContent dividers>
            <Stack spacing={2.5}>
              <Alert severity="info" variant="outlined">
                Synthetic synchronization metadata only. Unknown or missing telemetry is not treated
                as healthy, and this dialog does not retry anything.
              </Alert>
              <DetailFieldList
                items={[
                  { label: "Synthetic device ID", value: row.id },
                  { label: "Hospital", value: row.hospitalName },
                  {
                    label: "Connection",
                    value: (
                      <StatusBadge
                        label={CONNECTION_LABEL[row.connection].label}
                        tone={CONNECTION_LABEL[row.connection].tone}
                      />
                    ),
                  },
                  {
                    label: "Last seen (synthetic)",
                    value: row.lastSeenAt ? formatTimestamp(row.lastSeenAt) : "Not reported",
                  },
                  {
                    label: "Last successful synchronization",
                    value: row.lastSuccessfulSyncAt
                      ? formatTimestamp(row.lastSuccessfulSyncAt)
                      : "None recorded",
                  },
                  { label: "Pending operations", value: String(row.pendingCount) },
                  { label: "Failed operations", value: String(row.failedCount) },
                  {
                    label: "Latest error",
                    value: row.latestErrorSummary ?? "No failed operation is recorded.",
                    fullWidth: true,
                  },
                  {
                    label: "Retry status",
                    value: latest ? RETRY_LABEL[latest.retryPresentation] : "Not reported",
                    fullWidth: true,
                  },
                ]}
              />
              <Typography variant="caption" color="text.secondary">
                Portal retry is not implemented. No verified backend retry contract or safe retry
                semantics exist.
              </Typography>
            </Stack>
          </DialogContent>
          <DialogActions sx={{ px: 3, py: 2, flexWrap: "wrap", gap: 1 }}>
            <Button onClick={() => onShowInHistory(row.id)}>Show in history</Button>
            <Button variant="contained" onClick={onClose}>
              Close
            </Button>
          </DialogActions>
        </>
      ) : null}
    </Dialog>
  );
}
