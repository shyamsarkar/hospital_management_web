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
import type { SyncOperationRecord } from "@/api/contracts";
import { OPERATION_STATUS_LABEL, RETRY_LABEL } from "./syncLabels";

export interface SyncRecordDetailDialogProps {
  record: SyncOperationRecord | null;
  onClose: () => void;
}

export function SyncRecordDetailDialog({ record, onClose }: SyncRecordDetailDialogProps) {
  const titleId = useId();

  return (
    <Dialog
      open={Boolean(record)}
      onClose={onClose}
      aria-labelledby={titleId}
      maxWidth="sm"
      fullWidth
    >
      {record ? (
        <>
          <DialogTitle id={titleId}>{record.operationLabel}</DialogTitle>
          <DialogContent dividers>
            <Stack spacing={2.5}>
              <Alert severity="info" variant="outlined">
                Read-only synthetic synchronization record. It is not a clinical payload and it
                cannot be replayed from this portal.
              </Alert>
              <DetailFieldList
                items={[
                  { label: "Synthetic record ID", value: record.id },
                  { label: "Device", value: record.deviceLabel },
                  { label: "Hospital", value: record.hospitalName },
                  {
                    label: "Status",
                    value: (
                      <StatusBadge
                        label={OPERATION_STATUS_LABEL[record.status].label}
                        tone={OPERATION_STATUS_LABEL[record.status].tone}
                      />
                    ),
                  },
                  { label: "Started (synthetic)", value: formatTimestamp(record.startedAt) },
                  {
                    label: "Completed (synthetic)",
                    value: record.completedAt
                      ? formatTimestamp(record.completedAt)
                      : "Not completed",
                  },
                  {
                    label: "Error detail",
                    value: record.errorSummary ?? "No error is recorded for this operation.",
                    fullWidth: true,
                  },
                  {
                    label: "Retry status",
                    value: RETRY_LABEL[record.retryPresentation],
                    fullWidth: true,
                  },
                ]}
              />
              <Typography variant="caption" color="text.secondary">
                Retry status is descriptive only. There is no retry action.
              </Typography>
            </Stack>
          </DialogContent>
          <DialogActions sx={{ px: 3, py: 2 }}>
            <Button variant="contained" onClick={onClose}>
              Close
            </Button>
          </DialogActions>
        </>
      ) : null}
    </Dialog>
  );
}
