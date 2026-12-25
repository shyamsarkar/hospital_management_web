import { useMemo, useState } from "react";
import {
  Box,
  Button,
  Card,
  CardContent,
  Divider,
  Grid,
  IconButton,
  MenuItem,
  Stack,
  TextField,
  Tooltip,
  Typography,
} from "@mui/material";
import AddIcon from "@mui/icons-material/Add";
import VisibilityOutlinedIcon from "@mui/icons-material/VisibilityOutlined";
import EditOutlinedIcon from "@mui/icons-material/EditOutlined";
import { DataTable, type DataTableColumn } from "@/components/DataTable";
import { SearchFilterBar } from "@/components/SearchFilterBar";
import { StatusBadge } from "@/components/StatusBadge";
import { MockDataBanner } from "@/components/MockDataBanner";
import { ModuleScaffoldCard } from "@/components/ModuleScaffoldCard";
import { useNotification } from "@/app/providers/NotificationProvider";
import { SYNTHETIC_PERMISSION_CATALOG, SYNTHETIC_ROLES } from "@/mocks/adminFixtures";
import type { PermissionCatalogItem, PortalRoleRecord } from "@/api/contracts";
import { formatTimestamp } from "@/lib/formatters";
import { RoleFormDialog, type RoleFormValues } from "./RoleFormDialog";
import { RoleDetailDialog } from "./RoleDetailDialog";

export function RolesPermissionsFeature() {
  const { notify } = useNotification();

  // In-memory synthetic preview state ONLY (never persisted to storage or backend).
  const [roles, setRoles] = useState<PortalRoleRecord[]>(() => [...SYNTHETIC_ROLES]);
  const [search, setSearch] = useState("");
  const [typeFilter, setTypeFilter] = useState<"all" | "system" | "custom">("all");

  const [formOpen, setFormOpen] = useState(false);
  const [editingRole, setEditingRole] = useState<PortalRoleRecord | null>(null);
  const [selectedRole, setSelectedRole] = useState<PortalRoleRecord | null>(null);

  const filteredRoles = useMemo(() => {
    const query = search.trim().toLowerCase();
    return roles.filter((role) => {
      if (typeFilter === "system" && !role.isSystemRole) {
        return false;
      }
      if (typeFilter === "custom" && role.isSystemRole) {
        return false;
      }
      if (!query) {
        return true;
      }
      return (
        role.name.toLowerCase().includes(query) || role.description.toLowerCase().includes(query)
      );
    });
  }, [roles, search, typeFilter]);

  const groupedCatalog = useMemo(() => {
    const map = new Map<string, PermissionCatalogItem[]>();
    for (const item of SYNTHETIC_PERMISSION_CATALOG) {
      const existing = map.get(item.group) ?? [];
      existing.push(item);
      map.set(item.group, existing);
    }
    return [...map.entries()];
  }, []);

  const handleOpenCreate = () => {
    setEditingRole(null);
    setFormOpen(true);
  };

  const handleOpenEdit = (role: PortalRoleRecord) => {
    if (role.isSystemRole) {
      return;
    }
    setSelectedRole(null);
    setEditingRole(role);
    setFormOpen(true);
  };

  const handleFormSubmit = (values: RoleFormValues) => {
    const nowIso = new Date().toISOString();
    if (editingRole) {
      setRoles((prev) =>
        prev.map((item) =>
          item.id === editingRole.id ? { ...item, ...values, updatedAt: nowIso } : item,
        ),
      );
      notify(`Updated "${values.name}" in local synthetic preview (not persisted).`, "success");
    } else {
      const created: PortalRoleRecord = {
        id: `syn-role-${String(Date.now()).slice(-6)}`,
        name: values.name,
        description: values.description,
        isSystemRole: false,
        permissionKeys: values.permissionKeys,
        updatedAt: nowIso,
      };
      setRoles((prev) => [created, ...prev]);
      notify(`Created "${values.name}" in local synthetic preview (not persisted).`, "success");
    }
    setFormOpen(false);
    setEditingRole(null);
  };

  const columns: readonly DataTableColumn<PortalRoleRecord>[] = [
    { id: "name", label: "Role Name", minWidth: 200, render: (row) => row.name },
    {
      id: "type",
      label: "Type",
      minWidth: 140,
      render: (row) => (
        <StatusBadge
          label={row.isSystemRole ? "System (read-only)" : "Custom"}
          tone={row.isSystemRole ? "info" : "neutral"}
        />
      ),
    },
    {
      id: "permissions",
      label: "Permissions",
      align: "right",
      minWidth: 110,
      render: (row) => `${row.permissionKeys.length}`,
    },
    { id: "description", label: "Description", minWidth: 240, render: (row) => row.description },
    {
      id: "updated",
      label: "Updated (synthetic)",
      minWidth: 160,
      render: (row) => formatTimestamp(row.updatedAt),
    },
    {
      id: "actions",
      label: "Actions",
      align: "right",
      minWidth: 100,
      render: (row) => (
        <Stack direction="row" spacing={0.5} justifyContent="flex-end">
          <Tooltip title={`View ${row.name}`}>
            <IconButton
              size="small"
              aria-label={`View ${row.name}`}
              onClick={(event) => {
                event.stopPropagation();
                setSelectedRole(row);
              }}
            >
              <VisibilityOutlinedIcon fontSize="small" />
            </IconButton>
          </Tooltip>
          {!row.isSystemRole ? (
            <Tooltip title={`Edit ${row.name}`}>
              <IconButton
                size="small"
                aria-label={`Edit ${row.name}`}
                onClick={(event) => {
                  event.stopPropagation();
                  handleOpenEdit(row);
                }}
              >
                <EditOutlinedIcon fontSize="small" />
              </IconButton>
            </Tooltip>
          ) : null}
        </Stack>
      ),
    },
  ];

  const hasFilters = search.trim().length > 0 || typeFilter !== "all";

  return (
    <Stack spacing={2.5}>
      <MockDataBanner description="Showing illustrative role definitions and sample permission groups. No final Rails permission codes, inheritance rules, or RBAC enforcement are implemented." />

      <Stack
        direction={{ xs: "column", md: "row" }}
        justifyContent="space-between"
        alignItems={{ xs: "stretch", md: "center" }}
        spacing={2}
      >
        <SearchFilterBar
          searchValue={search}
          onSearchChange={setSearch}
          searchLabel="Search roles"
          placeholder="Role name or description..."
          filters={
            <TextField
              select
              size="small"
              label="Role type"
              value={typeFilter}
              onChange={(event) => setTypeFilter(event.target.value as "all" | "system" | "custom")}
              sx={{ minWidth: 170 }}
            >
              <MenuItem value="all">All types</MenuItem>
              <MenuItem value="system">System (read-only)</MenuItem>
              <MenuItem value="custom">Custom</MenuItem>
            </TextField>
          }
          onReset={() => {
            setSearch("");
            setTypeFilter("all");
          }}
          resetDisabled={!hasFilters}
        />

        <Button
          variant="contained"
          startIcon={<AddIcon />}
          onClick={handleOpenCreate}
          sx={{ flexShrink: 0 }}
        >
          Create Role
        </Button>
      </Stack>

      <DataTable
        ariaLabel="Roles listing"
        columns={columns}
        rows={filteredRoles}
        getRowId={(row) => row.id}
        onRowClick={(row) => setSelectedRole(row)}
        emptyTitle="No roles match your filters"
        emptyDescription="Clear search or type filters, or create a synthetic custom role."
      />

      <Card>
        <CardContent sx={{ p: { xs: 2, sm: 3 } }}>
          <Stack spacing={2}>
            <Box>
              <Typography variant="h2" component="h2">
                Illustrative Permission Catalogue
              </Typography>
              <Typography variant="body2" color="text.secondary" sx={{ mt: 0.5 }}>
                Grouped strictly for UI layout preview. Final permission codes, descriptions, and
                mutation rules must come from the reviewed Rails OpenAPI specification.
              </Typography>
            </Box>
            <Divider />
            <Grid container spacing={2.5}>
              {groupedCatalog.map(([groupName, items]) => (
                <Grid key={groupName} size={{ xs: 12, md: 6 }}>
                  <Typography variant="h3" component="h3" sx={{ mb: 1 }}>
                    {groupName}
                  </Typography>
                  <Stack spacing={1}>
                    {items.map((perm) => (
                      <Box key={perm.key}>
                        <Typography variant="body2" fontWeight={500}>
                          {perm.label}
                        </Typography>
                        <Typography variant="caption" color="text.secondary" display="block">
                          {perm.description}
                        </Typography>
                      </Box>
                    ))}
                  </Stack>
                </Grid>
              ))}
            </Grid>
          </Stack>
        </CardContent>
      </Card>

      <ModuleScaffoldCard
        statusLabel="Synthetic UI implemented"
        phaseLabel="Phase 5 — Backend integration pending"
        purpose="Role listing, filtering, detail view, grouped permission presentation, and custom role creation/editing UI are implemented against illustrative fixtures."
        plannedCapabilities={[
          "Server-supplied permission catalogue and authoritative RBAC grants",
          "Backend-enforced protected-role rules and conflict handling",
          "Confirmed refresh of effective user permissions after changes",
        ]}
        contractDependencies={[
          "Proposed (unverified): GET /api/v1/permissions and GET/POST/PATCH /api/v1/roles",
          "Missing contract: permission mutation and exact role-assignment schemas",
          "Unresolved business decisions: role inheritance, custom-role scope, and protected roles",
        ]}
      />

      <RoleFormDialog
        open={formOpen}
        editingRole={editingRole}
        permissionCatalog={SYNTHETIC_PERMISSION_CATALOG}
        onClose={() => {
          setFormOpen(false);
          setEditingRole(null);
        }}
        onSubmit={handleFormSubmit}
      />

      <RoleDetailDialog
        role={selectedRole}
        permissionCatalog={SYNTHETIC_PERMISSION_CATALOG}
        onClose={() => setSelectedRole(null)}
        onEdit={handleOpenEdit}
      />
    </Stack>
  );
}
