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
import type {
  EntityStatus,
  PortalRoleRecord,
  PortalUserRecord,
  TenantHospitalRecord,
} from "@/api/contracts";

/**
 * UI-only validation schema. Backend remains authoritative for uniqueness,
 * membership compatibility, invitation rules, and role assignment policy.
 */
const userFormSchema = z.object({
  displayName: z.string().trim().min(2, "Enter a display name (min 2 characters)."),
  email: z.string().trim().email("Enter a valid email address."),
  hospitalId: z.string().min(1, "Select a hospital/tenant."),
  roleId: z.string().min(1, "Select a role."),
  status: z.enum(["active", "inactive"]),
});

export type UserFormValues = z.infer<typeof userFormSchema>;

export interface UserFormDialogProps {
  open: boolean;
  editingUser: PortalUserRecord | null;
  hospitals: readonly TenantHospitalRecord[];
  roles: readonly PortalRoleRecord[];
  onClose: () => void;
  onSubmit: (values: UserFormValues) => void;
}

export function UserFormDialog({
  open,
  editingUser,
  hospitals,
  roles,
  onClose,
  onSubmit,
}: UserFormDialogProps) {
  const titleId = useId();
  const isEditing = Boolean(editingUser);

  const { control, handleSubmit, reset } = useForm<UserFormValues>({
    resolver: zodResolver(userFormSchema),
    defaultValues: {
      displayName: "",
      email: "",
      hospitalId: "",
      roleId: "",
      status: "active",
    },
  });

  useEffect(() => {
    if (open) {
      if (editingUser) {
        reset({
          displayName: editingUser.displayName,
          email: editingUser.email,
          hospitalId: editingUser.hospitalId,
          roleId: editingUser.roleId,
          status: editingUser.status,
        });
      } else {
        reset({
          displayName: "",
          email: "",
          hospitalId: hospitals[0]?.id ?? "",
          roleId: roles[0]?.id ?? "",
          status: "active",
        });
      }
    }
  }, [open, editingUser, hospitals, roles, reset]);

  const statusOptions: { value: EntityStatus; label: string }[] = [
    { value: "active", label: "Active" },
    { value: "inactive", label: "Inactive" },
  ];

  return (
    <Dialog open={open} onClose={onClose} aria-labelledby={titleId} maxWidth="sm" fullWidth>
      <DialogTitle id={titleId}>{isEditing ? "Edit User" : "Add User"}</DialogTitle>
      <form onSubmit={handleSubmit(onSubmit)} noValidate>
        <DialogContent dividers>
          <Stack spacing={2.5}>
            <Alert severity="info" variant="outlined">
              UI preview only — does not send invitations, create accounts, or persist to a backend.
            </Alert>
            <FormTextField name="displayName" control={control} label="Display name" required />
            <FormTextField
              name="email"
              control={control}
              label="Email address"
              type="email"
              required
            />
            <FormSelectField
              name="hospitalId"
              control={control}
              label="Hospital / tenant"
              options={hospitals.map((h) => ({ value: h.id, label: h.name }))}
              required
            />
            <FormSelectField
              name="roleId"
              control={control}
              label="Role (illustrative)"
              options={roles.map((r) => ({ value: r.id, label: r.name }))}
              required
            />
            <FormSelectField
              name="status"
              control={control}
              label="Account status"
              options={statusOptions}
            />
          </Stack>
        </DialogContent>
        <DialogActions sx={{ px: 3, py: 2 }}>
          <Button onClick={onClose}>Cancel</Button>
          <Button type="submit" variant="contained">
            {isEditing ? "Save changes (preview)" : "Create user (preview)"}
          </Button>
        </DialogActions>
      </form>
    </Dialog>
  );
}
