import { useMemo, useState } from "react";
import { Button, IconButton, MenuItem, Stack, TextField, Tooltip } from "@mui/material";
import AddIcon from "@mui/icons-material/Add";
import VisibilityOutlinedIcon from "@mui/icons-material/VisibilityOutlined";
import EditOutlinedIcon from "@mui/icons-material/EditOutlined";
import PowerSettingsNewIcon from "@mui/icons-material/PowerSettingsNew";
import { DataTable, type DataTableColumn } from "@/components/DataTable";
import { SearchFilterBar } from "@/components/SearchFilterBar";
import { PaginationBar } from "@/components/PaginationBar";
import { StatusBadge } from "@/components/StatusBadge";
import { ConfirmDialog } from "@/components/ConfirmDialog";
import { MockDataBanner } from "@/components/MockDataBanner";
import { ModuleScaffoldCard } from "@/components/ModuleScaffoldCard";
import { useNotification } from "@/app/providers/NotificationProvider";
import { SYNTHETIC_HOSPITALS, SYNTHETIC_ROLES, SYNTHETIC_USERS } from "@/mocks/adminFixtures";
import type { EntityStatus, PortalUserRecord } from "@/api/contracts";
import { formatTimestamp } from "@/lib/formatters";
import { UserFormDialog, type UserFormValues } from "./UserFormDialog";
import { UserDetailDialog } from "./UserDetailDialog";

export function UsersFeature() {
  const { notify } = useNotification();

  // In-memory synthetic preview state ONLY (never persisted to storage or backend).
  const [users, setUsers] = useState<PortalUserRecord[]>(() => [...SYNTHETIC_USERS]);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<"all" | EntityStatus>("all");
  const [hospitalFilter, setHospitalFilter] = useState<string>("all");
  const [page, setPage] = useState(1);
  const [perPage, setPerPage] = useState(10);

  const [formOpen, setFormOpen] = useState(false);
  const [editingUser, setEditingUser] = useState<PortalUserRecord | null>(null);
  const [selectedUser, setSelectedUser] = useState<PortalUserRecord | null>(null);
  const [toggleTarget, setToggleTarget] = useState<PortalUserRecord | null>(null);

  const filteredUsers = useMemo(() => {
    const query = search.trim().toLowerCase();
    return users.filter((user) => {
      if (statusFilter !== "all" && user.status !== statusFilter) {
        return false;
      }
      if (hospitalFilter !== "all" && user.hospitalId !== hospitalFilter) {
        return false;
      }
      if (!query) {
        return true;
      }
      return (
        user.displayName.toLowerCase().includes(query) ||
        user.email.toLowerCase().includes(query) ||
        user.roleName.toLowerCase().includes(query)
      );
    });
  }, [users, search, statusFilter, hospitalFilter]);

  const paginatedUsers = useMemo(() => {
    const start = (page - 1) * perPage;
    return filteredUsers.slice(start, start + perPage);
  }, [filteredUsers, page, perPage]);

  const handleOpenAdd = () => {
    setEditingUser(null);
    setFormOpen(true);
  };

  const handleOpenEdit = (user: PortalUserRecord) => {
    setSelectedUser(null);
    setEditingUser(user);
    setFormOpen(true);
  };

  const handleFormSubmit = (values: UserFormValues) => {
    const hospital = SYNTHETIC_HOSPITALS.find((h) => h.id === values.hospitalId);
    const role = SYNTHETIC_ROLES.find((r) => r.id === values.roleId);
    const hospitalName = hospital?.name ?? "Unknown";
    const roleName = role?.name ?? "Unknown";

    if (editingUser) {
      setUsers((prev) =>
        prev.map((item) =>
          item.id === editingUser.id ? { ...item, ...values, hospitalName, roleName } : item,
        ),
      );
      notify(
        `Updated "${values.displayName}" in local synthetic preview (not persisted).`,
        "success",
      );
    } else {
      const created: PortalUserRecord = {
        id: `syn-user-${String(Date.now()).slice(-6)}`,
        ...values,
        hospitalName,
        roleName,
        lastActiveAt: null,
      };
      setUsers((prev) => [created, ...prev]);
      setPage(1);
      notify(
        `Added "${values.displayName}" in local synthetic preview (not persisted).`,
        "success",
      );
    }
    setFormOpen(false);
    setEditingUser(null);
  };

  const handleConfirmToggle = () => {
    if (!toggleTarget) {
      return;
    }
    const nextStatus: EntityStatus = toggleTarget.status === "active" ? "inactive" : "active";
    setUsers((prev) =>
      prev.map((item) => (item.id === toggleTarget.id ? { ...item, status: nextStatus } : item)),
    );
    if (selectedUser?.id === toggleTarget.id) {
      setSelectedUser((prev) => (prev ? { ...prev, status: nextStatus } : null));
    }
    notify(
      `Set "${toggleTarget.displayName}" to ${nextStatus} in local synthetic preview (not persisted).`,
      "info",
    );
    setToggleTarget(null);
  };

  const columns: readonly DataTableColumn<PortalUserRecord>[] = [
    { id: "name", label: "Display Name", minWidth: 180, render: (row) => row.displayName },
    { id: "email", label: "Email (synthetic)", minWidth: 210, render: (row) => row.email },
    {
      id: "hospital",
      label: "Hospital / Tenant",
      minWidth: 180,
      render: (row) => row.hospitalName,
    },
    { id: "role", label: "Role (illustrative)", minWidth: 160, render: (row) => row.roleName },
    {
      id: "status",
      label: "Status",
      minWidth: 100,
      render: (row) => (
        <StatusBadge
          label={row.status === "active" ? "Active" : "Inactive"}
          tone={row.status === "active" ? "success" : "neutral"}
        />
      ),
    },
    {
      id: "lastActive",
      label: "Last Active",
      minWidth: 150,
      render: (row) => (row.lastActiveAt ? formatTimestamp(row.lastActiveAt) : "Never"),
    },
    {
      id: "actions",
      label: "Actions",
      align: "right",
      minWidth: 130,
      render: (row) => (
        <Stack direction="row" spacing={0.5} justifyContent="flex-end">
          <Tooltip title={`View ${row.displayName}`}>
            <IconButton
              size="small"
              aria-label={`View ${row.displayName}`}
              onClick={(event) => {
                event.stopPropagation();
                setSelectedUser(row);
              }}
            >
              <VisibilityOutlinedIcon fontSize="small" />
            </IconButton>
          </Tooltip>
          <Tooltip title={`Edit ${row.displayName}`}>
            <IconButton
              size="small"
              aria-label={`Edit ${row.displayName}`}
              onClick={(event) => {
                event.stopPropagation();
                handleOpenEdit(row);
              }}
            >
              <EditOutlinedIcon fontSize="small" />
            </IconButton>
          </Tooltip>
          <Tooltip
            title={
              row.status === "active"
                ? `Deactivate ${row.displayName}`
                : `Activate ${row.displayName}`
            }
          >
            <IconButton
              size="small"
              aria-label={
                row.status === "active"
                  ? `Deactivate ${row.displayName}`
                  : `Activate ${row.displayName}`
              }
              onClick={(event) => {
                event.stopPropagation();
                setToggleTarget(row);
              }}
            >
              <PowerSettingsNewIcon fontSize="small" />
            </IconButton>
          </Tooltip>
        </Stack>
      ),
    },
  ];

  const hasFilters = search.trim().length > 0 || statusFilter !== "all" || hospitalFilter !== "all";

  return (
    <Stack spacing={2.5}>
      <MockDataBanner description="Showing synthetic user/membership fixtures (*.invalid addresses). No accounts are created, invited, or persisted. No Rails API is connected." />

      <Stack
        direction={{ xs: "column", md: "row" }}
        justifyContent="space-between"
        alignItems={{ xs: "stretch", md: "center" }}
        spacing={2}
      >
        <SearchFilterBar
          searchValue={search}
          onSearchChange={(val) => {
            setSearch(val);
            setPage(1);
          }}
          searchLabel="Search users"
          placeholder="Name, email, or role..."
          filters={
            <Stack direction={{ xs: "column", sm: "row" }} spacing={1.5}>
              <TextField
                select
                size="small"
                label="Status"
                value={statusFilter}
                onChange={(event) => {
                  setStatusFilter(event.target.value as "all" | EntityStatus);
                  setPage(1);
                }}
                sx={{ minWidth: 135 }}
              >
                <MenuItem value="all">All statuses</MenuItem>
                <MenuItem value="active">Active</MenuItem>
                <MenuItem value="inactive">Inactive</MenuItem>
              </TextField>
              <TextField
                select
                size="small"
                label="Hospital"
                value={hospitalFilter}
                onChange={(event) => {
                  setHospitalFilter(event.target.value);
                  setPage(1);
                }}
                sx={{ minWidth: 190 }}
              >
                <MenuItem value="all">All hospitals</MenuItem>
                {SYNTHETIC_HOSPITALS.map((hospital) => (
                  <MenuItem key={hospital.id} value={hospital.id}>
                    {hospital.name}
                  </MenuItem>
                ))}
              </TextField>
            </Stack>
          }
          onReset={() => {
            setSearch("");
            setStatusFilter("all");
            setHospitalFilter("all");
            setPage(1);
          }}
          resetDisabled={!hasFilters}
        />

        <Button
          variant="contained"
          startIcon={<AddIcon />}
          onClick={handleOpenAdd}
          sx={{ flexShrink: 0 }}
        >
          Add User
        </Button>
      </Stack>

      <DataTable
        ariaLabel="Users listing"
        columns={columns}
        rows={paginatedUsers}
        getRowId={(row) => row.id}
        onRowClick={(row) => setSelectedUser(row)}
        emptyTitle="No users match your filters"
        emptyDescription="Clear the search or filters, or add a synthetic preview user."
      />

      <PaginationBar
        page={page}
        perPage={perPage}
        totalCount={filteredUsers.length}
        onPageChange={setPage}
        onPerPageChange={(next) => {
          setPerPage(next);
          setPage(1);
        }}
      />

      <ModuleScaffoldCard
        statusLabel="Synthetic UI implemented"
        phaseLabel="Phase 5 — Backend integration pending"
        purpose="User/membership table, search, status/hospital filters, pagination, detail view, add/edit forms, and status confirmation dialog are implemented against local fixtures."
        plannedCapabilities={[
          "Server-backed user account/invitation/activation lifecycle (if supported)",
          "Multi-tenant membership and facility-scope assignment",
          "Cache invalidation of effective permissions after role/status mutations",
        ]}
        contractDependencies={[
          "Proposed (unverified): CRUD /api/v1/memberships and GET /api/v1/auth/me",
          "Missing contract: user account lifecycle, invitation, and activation endpoints",
          "Open decision: multi-membership rules and role assignment compatibility",
        ]}
      />

      <UserFormDialog
        open={formOpen}
        editingUser={editingUser}
        hospitals={SYNTHETIC_HOSPITALS}
        roles={SYNTHETIC_ROLES}
        onClose={() => {
          setFormOpen(false);
          setEditingUser(null);
        }}
        onSubmit={handleFormSubmit}
      />

      <UserDetailDialog
        user={selectedUser}
        onClose={() => setSelectedUser(null)}
        onEdit={handleOpenEdit}
        onToggleStatus={(user) => setToggleTarget(user)}
      />

      <ConfirmDialog
        open={Boolean(toggleTarget)}
        title={toggleTarget?.status === "active" ? "Deactivate account?" : "Activate account?"}
        description={
          toggleTarget
            ? `This updates "${toggleTarget.displayName}" in the local synthetic preview only. Real account changes require backend authorization and confirmation.`
            : ""
        }
        confirmLabel={toggleTarget?.status === "active" ? "Deactivate" : "Activate"}
        tone={toggleTarget?.status === "active" ? "danger" : "default"}
        onConfirm={handleConfirmToggle}
        onCancel={() => setToggleTarget(null)}
      />
    </Stack>
  );
}
