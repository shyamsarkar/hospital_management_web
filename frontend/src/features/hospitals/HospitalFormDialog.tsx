import { useEffect, useId } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import {
  Alert,
  Button,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  Stack,
} from "@mui/material";
import { FormSelectField, FormTextField } from "@/components/FormFields";
import type { EntityStatus, TenantHospitalRecord } from "@/api/contracts";

/**
 * UI-only validation schema. Final length, uniqueness, and format rules must
 * mirror the approved Rails OpenAPI schema once available.
 */
const hospitalFormSchema = z.object({
  name: z.string().trim().min(2, "Enter a hospital/tenant display name (min 2 characters)."),
  code: z.string().trim().min(2, "Enter a short identifier code (min 2 characters)."),
  regionLabel: z.string().trim().min(2, "Enter a region or location label."),
  contactEmail: z.string().trim().email("Enter a valid email address."),
  facilityCount: z.coerce
    .number()
    .int("Facility count must be a whole number.")
    .min(1, "Enter at least 1 facility."),
  status: z.enum(["active", "inactive"]),
});

export type HospitalFormInput = z.input<typeof hospitalFormSchema>;
export type HospitalFormValues = z.output<typeof hospitalFormSchema>;

export interface HospitalFormDialogProps {
  open: boolean;
  editingHospital: TenantHospitalRecord | null;
  onClose: () => void;
  onSubmit: (values: HospitalFormValues) => void;
}

export function HospitalFormDialog({
  open,
  editingHospital,
  onClose,
  onSubmit,
}: HospitalFormDialogProps) {
  const titleId = useId();
  const isEditing = Boolean(editingHospital);

  const { control, handleSubmit, reset } = useForm<HospitalFormInput, unknown, HospitalFormValues>({
    resolver: zodResolver(hospitalFormSchema),
    defaultValues: {
      name: "",
      code: "",
      regionLabel: "",
      contactEmail: "",
      facilityCount: 1,
      status: "active",
    },
  });

  useEffect(() => {
    if (open) {
      if (editingHospital) {
        reset({
          name: editingHospital.name,
          code: editingHospital.code,
          regionLabel: editingHospital.regionLabel,
          contactEmail: editingHospital.contactEmail,
          facilityCount: editingHospital.facilityCount,
          status: editingHospital.status,
        });
      } else {
        reset({
          name: "",
          code: "",
          regionLabel: "",
          contactEmail: "",
          facilityCount: 1,
          status: "active",
        });
      }
    }
  }, [open, editingHospital, reset]);

  const statusOptions: { value: EntityStatus; label: string }[] = [
    { value: "active", label: "Active" },
    { value: "inactive", label: "Inactive" },
  ];

  return (
    <Dialog open={open} onClose={onClose} aria-labelledby={titleId} maxWidth="sm" fullWidth>
      <DialogTitle id={titleId}>{isEditing ? "Edit Hospital" : "Add Hospital"}</DialogTitle>
      <form onSubmit={handleSubmit(onSubmit)} noValidate>
        <DialogContent dividers>
          <Stack spacing={2.5}>
            <Alert severity="info" variant="outlined">
              UI preview only — submitting updates in-memory synthetic state and does not persist to
              a backend.
            </Alert>
            <FormTextField name="name" control={control} label="Hospital / tenant name" required />
            <Stack direction={{ xs: "column", sm: "row" }} spacing={2}>
              <FormTextField name="code" control={control} label="Code" required />
              <FormTextField
                name="facilityCount"
                control={control}
                label="Facility count"
                type="number"
                slotProps={{ htmlInput: { min: 1 } }}
                required
              />
            </Stack>
            <FormTextField
              name="regionLabel"
              control={control}
              label="Region / location"
              required
            />
            <FormTextField
              name="contactEmail"
              control={control}
              label="Contact email"
              type="email"
              required
            />
            <FormSelectField
              name="status"
              control={control}
              label="Status"
              options={statusOptions}
            />
          </Stack>
        </DialogContent>
        <DialogActions sx={{ px: 3, py: 2 }}>
          <Button onClick={onClose}>Cancel</Button>
          <Button type="submit" variant="contained">
            {isEditing ? "Save changes (preview)" : "Create hospital (preview)"}
          </Button>
        </DialogActions>
      </form>
    </Dialog>
  );
}
