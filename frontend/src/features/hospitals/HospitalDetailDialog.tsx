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
import type { TenantHospitalRecord } from "@/api/contracts";

export interface HospitalDetailDialogProps {
  hospital: TenantHospitalRecord | null;
  onClose: () => void;
  onEdit: (hospital: TenantHospitalRecord) => void;
  onToggleStatus: (hospital: TenantHospitalRecord) => void;
}

export function HospitalDetailDialog({
  hospital,
  onClose,
  onEdit,
  onToggleStatus,
}: HospitalDetailDialogProps) {
  const titleId = useId();

  return (
    <Dialog
      open={Boolean(hospital)}
      onClose={onClose}
      aria-labelledby={titleId}
      maxWidth="sm"
      fullWidth
    >
      {hospital ? (
        <>
          <DialogTitle id={titleId}>{hospital.name}</DialogTitle>
          <DialogContent dividers>
            <Stack spacing={2.5}>
              <DetailFieldList
                items={[
                  { label: "Synthetic ID", value: hospital.id },
                  { label: "Code", value: hospital.code },
                  {
                    label: "Status",
                    value: (
                      <StatusBadge
                        label={hospital.status === "active" ? "Active" : "Inactive"}
                        tone={hospital.status === "active" ? "success" : "neutral"}
                      />
                    ),
                  },
                  { label: "Facilities", value: String(hospital.facilityCount) },
                  { label: "Region", value: hospital.regionLabel },
                  { label: "Contact email", value: hospital.contactEmail },
                  {
                    label: "Last updated (synthetic)",
                    value: formatTimestamp(hospital.updatedAt),
                    fullWidth: true,
                  },
                ]}
              />
              <Typography variant="caption" color="text.secondary">
                Note: Tenant-versus-hospital terminology and facility/department sub-resources await
                final backend OpenAPI confirmation.
              </Typography>
            </Stack>
          </DialogContent>
          <DialogActions sx={{ px: 3, py: 2, flexWrap: "wrap", gap: 1 }}>
            <Button
              color={hospital.status === "active" ? "warning" : "success"}
              onClick={() => onToggleStatus(hospital)}
            >
              {hospital.status === "active" ? "Deactivate" : "Activate"}
            </Button>
            <Button onClick={() => onEdit(hospital)}>Edit</Button>
            <Button variant="contained" onClick={onClose}>
              Close
            </Button>
          </DialogActions>
        </>
      ) : null}
    </Dialog>
  );
}
