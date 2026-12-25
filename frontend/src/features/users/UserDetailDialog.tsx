import { useId } from "react";
import {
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
import type { PortalUserRecord } from "@/api/contracts";

export interface UserDetailDialogProps {
  user: PortalUserRecord | null;
  onClose: () => void;
  onEdit: (user: PortalUserRecord) => void;
  onToggleStatus: (user: PortalUserRecord) => void;
}

export function UserDetailDialog({ user, onClose, onEdit, onToggleStatus }: UserDetailDialogProps) {
  const titleId = useId();

  return (
    <Dialog
      open={Boolean(user)}
      onClose={onClose}
      aria-labelledby={titleId}
      maxWidth="sm"
      fullWidth
    >
      {user ? (
        <>
          <DialogTitle id={titleId}>{user.displayName}</DialogTitle>
          <DialogContent dividers>
            <Stack spacing={2.5}>
              <DetailFieldList
                items={[
                  { label: "Synthetic ID", value: user.id },
                  { label: "Email (synthetic)", value: user.email },
                  { label: "Hospital / Tenant", value: user.hospitalName },
                  { label: "Assigned Role (illustrative)", value: user.roleName },
                  {
                    label: "Account Status",
                    value: (
                      <StatusBadge
                        label={user.status === "active" ? "Active" : "Inactive"}
                        tone={user.status === "active" ? "success" : "neutral"}
                      />
                    ),
                  },
                  {
                    label: "Last Active (synthetic)",
                    value: user.lastActiveAt
                      ? formatTimestamp(user.lastActiveAt)
                      : "Never recorded",
                  },
                ]}
              />
              <Typography variant="caption" color="text.secondary">
                No clinical data or authentication secrets are shown. Multi-membership and facility
                scope rules await backend OpenAPI confirmation.
              </Typography>
            </Stack>
          </DialogContent>
          <DialogActions sx={{ px: 3, py: 2, flexWrap: "wrap", gap: 1 }}>
            <Button
              color={user.status === "active" ? "warning" : "success"}
              onClick={() => onToggleStatus(user)}
            >
              {user.status === "active" ? "Deactivate" : "Activate"}
            </Button>
            <Button onClick={() => onEdit(user)}>Edit</Button>
            <Button variant="contained" onClick={onClose}>
              Close
            </Button>
          </DialogActions>
        </>
      ) : null}
    </Dialog>
  );
}
