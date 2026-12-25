import { useEffect, useId, useMemo } from "react";
import { useForm, useWatch } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import {
  Alert,
  Box,
  Button,
  Checkbox,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  Divider,
  FormControlLabel,
  FormGroup,
  Stack,
  Typography,
} from "@mui/material";
import { FormTextField } from "@/components/FormFields";
import type { PermissionCatalogItem, PortalRoleRecord } from "@/api/contracts";

/**
 * UI-only validation schema. Backend remains authoritative for unique role
 * names, protected-role rules, and allowed permission grants.
 */
const roleFormSchema = z.object({
  name: z.string().trim().min(2, "Enter a role name (min 2 characters)."),
  description: z.string().trim().min(5, "Enter a concise role description (min 5 characters)."),
  permissionKeys: z.array(z.string()),
});

export type RoleFormValues = z.infer<typeof roleFormSchema>;

export interface RoleFormDialogProps {
  open: boolean;
  editingRole: PortalRoleRecord | null;
  permissionCatalog: readonly PermissionCatalogItem[];
  onClose: () => void;
  onSubmit: (values: RoleFormValues) => void;
}

export function RoleFormDialog({
  open,
  editingRole,
  permissionCatalog,
  onClose,
  onSubmit,
}: RoleFormDialogProps) {
  const titleId = useId();
  const isEditing = Boolean(editingRole);

  const { control, handleSubmit, reset, setValue } = useForm<RoleFormValues>({
    resolver: zodResolver(roleFormSchema),
    defaultValues: { name: "", description: "", permissionKeys: [] },
  });

  const selectedKeys = useWatch({ control, name: "permissionKeys" }) ?? [];

  useEffect(() => {
    if (open) {
      if (editingRole) {
        reset({
          name: editingRole.name,
          description: editingRole.description,
          permissionKeys: [...editingRole.permissionKeys],
        });
      } else {
        reset({ name: "", description: "", permissionKeys: [] });
      }
    }
  }, [open, editingRole, reset]);

  const groupedPermissions = useMemo(() => {
    const map = new Map<string, PermissionCatalogItem[]>();
    for (const item of permissionCatalog) {
      const existing = map.get(item.group) ?? [];
      existing.push(item);
      map.set(item.group, existing);
    }
    return [...map.entries()];
  }, [permissionCatalog]);

  const togglePermission = (key: string) => {
    const next = selectedKeys.includes(key)
      ? selectedKeys.filter((item) => item !== key)
      : [...selectedKeys, key];
    setValue("permissionKeys", next, { shouldDirty: true });
  };

  return (
    <Dialog open={open} onClose={onClose} aria-labelledby={titleId} maxWidth="sm" fullWidth>
      <DialogTitle id={titleId}>
        {isEditing ? "Edit Custom Role" : "Create Custom Role"}
      </DialogTitle>
      <form onSubmit={handleSubmit(onSubmit)} noValidate>
        <DialogContent dividers>
          <Stack spacing={2.5}>
            <Alert severity="info" variant="outlined">
              UI preview only — permission keys below are illustrative placeholders. No role
              inheritance rules or final Rails permission codes are assumed.
            </Alert>
            <FormTextField name="name" control={control} label="Role name" required />
            <FormTextField
              name="description"
              control={control}
              label="Description"
              multiline
              minRows={2}
              required
            />

            <Divider />

            <Stack spacing={2}>
              <Typography variant="h3" component="h3">
                Permissions ({selectedKeys.length} selected)
              </Typography>
              {groupedPermissions.map(([groupName, items]) => (
                <Box key={groupName}>
                  <Typography variant="subtitle2" sx={{ mb: 0.5 }}>
                    {groupName}
                  </Typography>
                  <FormGroup>
                    {items.map((perm) => (
                      <FormControlLabel
                        key={perm.key}
                        control={
                          <Checkbox
                            size="small"
                            checked={selectedKeys.includes(perm.key)}
                            onChange={() => togglePermission(perm.key)}
                          />
                        }
                        label={
                          <Box>
                            <Typography variant="body2">{perm.label}</Typography>
                            <Typography variant="caption" color="text.secondary" display="block">
                              {perm.description}
                            </Typography>
                          </Box>
                        }
                        sx={{ alignItems: "flex-start", mb: 0.75 }}
                      />
                    ))}
                  </FormGroup>
                </Box>
              ))}
            </Stack>
          </Stack>
        </DialogContent>
        <DialogActions sx={{ px: 3, py: 2 }}>
          <Button onClick={onClose}>Cancel</Button>
          <Button type="submit" variant="contained">
            {isEditing ? "Save role (preview)" : "Create role (preview)"}
          </Button>
        </DialogActions>
      </form>
    </Dialog>
  );
}
