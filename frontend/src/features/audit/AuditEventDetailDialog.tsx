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
import type { AuditEventRecord, AuditEventResult } from "@/api/contracts";

const RESULT_META: Record<AuditEventResult, { label: string; tone: StatusTone }> = {
  succeeded: { label: "Succeeded", tone: "success" },
  denied: { label: "Denied", tone: "warning" },
  failed: { label: "Failed", tone: "error" },
};

export interface AuditEventDetailDialogProps {
  event: AuditEventRecord | null;
  onClose: () => void;
}

export function AuditEventDetailDialog({ event, onClose }: AuditEventDetailDialogProps) {
  const titleId = useId();

  return (
    <Dialog
      open={Boolean(event)}
      onClose={onClose}
      aria-labelledby={titleId}
      maxWidth="sm"
      fullWidth
    >
      {event ? (
        <>
          <DialogTitle id={titleId}>{event.eventType}</DialogTitle>
          <DialogContent dividers>
            <Stack spacing={2.5}>
              <Alert severity="info" variant="outlined">
                Read-only Rails control-plane preview. This record cannot be edited or deleted, and
                it does not include a desktop clinical event.
              </Alert>
              <DetailFieldList
                items={[
                  { label: "Synthetic event ID", value: event.id },
                  { label: "Occurred (synthetic)", value: formatTimestamp(event.occurredAt) },
                  { label: "Actor", value: event.actorLabel },
                  { label: "Hospital", value: event.hospitalName },
                  { label: "Event type", value: event.eventType },
                  { label: "Event source", value: "Rails control plane" },
                  {
                    label: "Result",
                    value: (
                      <StatusBadge
                        label={RESULT_META[event.result].label}
                        tone={RESULT_META[event.result].tone}
                      />
                    ),
                  },
                  { label: "Request reference", value: event.requestReference },
                  { label: "Summary", value: event.summary, fullWidth: true },
                ]}
              />
              <Typography variant="caption" color="text.secondary">
                Desktop-originated patient access and clinical changes are not part of this record.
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
