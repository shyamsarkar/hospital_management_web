import { useId, useMemo } from "react";
import {
  Alert,
  Box,
  Button,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  Divider,
  List,
  ListItem,
  ListItemText,
  Stack,
  Typography,
} from "@mui/material";
import { DetailFieldList } from "@/components/DetailFieldList";
import { StatusBadge } from "@/components/StatusBadge";
import { formatTimestamp } from "@/lib/formatters";
import type { PermissionCatalogItem, PortalRoleRecord } from "@/api/contracts";

export interface RoleDetailDialogProps {
  role: PortalRoleRecord | null;
  permissionCatalog: readonly PermissionCatalogItem[];
  onClose: () => void;
  onEdit: (role: PortalRoleRecord) => void;
}

export function RoleDetailDialog({
  role,
  permissionCatalog,
  onClose,
  onEdit,
}: RoleDetailDialogProps) {
  const titleId = useId();

  const groupedGranted = useMemo(() => {
    if (!role) {
      return [];
    }
    const keySet = new Set(role.permissionKeys);
    const map = new Map<string, PermissionCatalogItem[]>();
    for (const item of permissionCatalog) {
      if (!keySet.has(item.key)) {
        continue;
      }
      const existing = map.get(item.group) ?? [];
      existing.push(item);
      map.set(item.group, existing);
    }
    return [...map.entries()];
  }, [role, permissionCatalog]);

  return (
    <Dialog
      open={Boolean(role)}
      onClose={onClose}
      aria-labelledby={titleId}
      maxWidth="sm"
      fullWidth
    >
      {role ? (
        <>
          <DialogTitle id={titleId}>{role.name}</DialogTitle>
          <DialogContent dividers>
            <Stack spacing={2.5}>
              {role.isSystemRole ? (
                <Alert severity="info" variant="outlined">
                  System/protected role preview — cannot be edited here. Final protection rules must
                  come from the Rails API.
                </Alert>
              ) : null}

              <DetailFieldList
                items={[
                  { label: "Synthetic ID", value: role.id },
                  {
                    label: "Role type",
                    value: (
                      <StatusBadge
                        label={role.isSystemRole ? "System (read-only)" : "Custom"}
                        tone={role.isSystemRole ? "info" : "neutral"}
                      />
                    ),
                  },
                  { label: "Description", value: role.description, fullWidth: true },
                  {
                    label: "Illustrative permissions",
                    value: `${role.permissionKeys.length} selected`,
                  },
                  {
                    label: "Updated (synthetic)",
                    value: formatTimestamp(role.updatedAt),
                  },
                ]}
              />

              <Divider />

              <Stack spacing={1.5}>
                <Typography variant="h3" component="h3">
                  Grouped Permissions (Illustrative)
                </Typography>
                {groupedGranted.length === 0 ? (
                  <Typography variant="body2" color="text.secondary">
                    No illustrative permissions selected for this role.
                  </Typography>
                ) : (
                  groupedGranted.map(([groupName, items]) => (
                    <Box key={groupName}>
                      <Typography variant="subtitle2">{groupName}</Typography>
                      <List dense disablePadding>
                        {items.map((item) => (
                          <ListItem key={item.key} disableGutters sx={{ py: 0.25 }}>
                            <ListItemText
                              primary={item.label}
                              secondary={item.description}
                              slotProps={{
                                primary: { variant: "body2" },
                                secondary: { variant: "caption" },
                              }}
                            />
                          </ListItem>
                        ))}
                      </List>
                    </Box>
                  ))
                )}
              </Stack>
            </Stack>
          </DialogContent>
          <DialogActions sx={{ px: 3, py: 2 }}>
            {!role.isSystemRole ? <Button onClick={() => onEdit(role)}>Edit role</Button> : null}
            <Button variant="contained" onClick={onClose}>
              Close
            </Button>
          </DialogActions>
        </>
      ) : null}
    </Dialog>
  );
}
