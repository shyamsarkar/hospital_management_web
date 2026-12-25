import { useMemo, useState } from "react";
import { Button, MenuItem, Stack, TextField, Tooltip, IconButton } from "@mui/material";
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
import { SYNTHETIC_HOSPITALS } from "@/mocks/adminFixtures";
import type { EntityStatus, TenantHospitalRecord } from "@/api/contracts";
import { formatTimestamp } from "@/lib/formatters";
import { HospitalFormDialog, type HospitalFormValues } from "./HospitalFormDialog";
import { HospitalDetailDialog } from "./HospitalDetailDialog";

export function HospitalsFeature() {
  const { notify } = useNotification();

  // In-memory synthetic preview state ONLY (never persisted to storage or backend).
  const [hospitals, setHospitals] = useState<TenantHospitalRecord[]>(() => [
    ...SYNTHETIC_HOSPITALS,
  ]);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<"all" | EntityStatus>("all");
  const [page, setPage] = useState(1);
  const [perPage, setPerPage] = useState(10);

  const [formOpen, setFormOpen] = useState(false);
  const [editingHospital, setEditingHospital] = useState<TenantHospitalRecord | null>(null);
  const [selectedHospital, setSelectedHospital] = useState<TenantHospitalRecord | null>(null);
  const [toggleTarget, setToggleTarget] = useState<TenantHospitalRecord | null>(null);

  const filteredHospitals = useMemo(() => {
    const query = search.trim().toLowerCase();
    return hospitals.filter((item) => {
      if (statusFilter !== "all" && item.status !== statusFilter) {
        return false;
      }
      if (!query) {
        return true;
      }
      return (
        item.name.toLowerCase().includes(query) ||
        item.code.toLowerCase().includes(query) ||
        item.regionLabel.toLowerCase().includes(query)
      );
    });
  }, [hospitals, search, statusFilter]);

  const paginatedHospitals = useMemo(() => {
    const start = (page - 1) * perPage;
    return filteredHospitals.slice(start, start + perPage);
  }, [filteredHospitals, page, perPage]);

  const handleOpenAdd = () => {
    setEditingHospital(null);
    setFormOpen(true);
  };

  const handleOpenEdit = (hospital: TenantHospitalRecord) => {
    setSelectedHospital(null);
    setEditingHospital(hospital);
    setFormOpen(true);
  };

  const handleFormSubmit = (values: HospitalFormValues) => {
    const nowIso = new Date().toISOString();
    if (editingHospital) {
      setHospitals((prev) =>
        prev.map((item) =>
          item.id === editingHospital.id ? { ...item, ...values, updatedAt: nowIso } : item,
        ),
      );
      notify(`Updated "${values.name}" in local synthetic preview (not persisted).`, "success");
    } else {
      const newRecord: TenantHospitalRecord = {
        id: `syn-hosp-${String(Date.now()).slice(-6)}`,
        ...values,
        updatedAt: nowIso,
      };
      setHospitals((prev) => [newRecord, ...prev]);
      setPage(1);
      notify(`Added "${values.name}" in local synthetic preview (not persisted).`, "success");
    }
    setFormOpen(false);
    setEditingHospital(null);
  };

  const handleConfirmToggle = () => {
    if (!toggleTarget) {
      return;
    }
    const nextStatus: EntityStatus = toggleTarget.status === "active" ? "inactive" : "active";
    setHospitals((prev) =>
      prev.map((item) =>
        item.id === toggleTarget.id
          ? { ...item, status: nextStatus, updatedAt: new Date().toISOString() }
          : item,
      ),
    );
    if (selectedHospital?.id === toggleTarget.id) {
      setSelectedHospital((prev) => (prev ? { ...prev, status: nextStatus } : null));
    }
    notify(
      `Set "${toggleTarget.name}" to ${nextStatus} in local synthetic preview (not persisted).`,
      "info",
    );
    setToggleTarget(null);
  };

  const columns: readonly DataTableColumn<TenantHospitalRecord>[] = [
    { id: "name", label: "Hospital / Tenant", minWidth: 200, render: (row) => row.name },
    { id: "code", label: "Code", minWidth: 110, render: (row) => row.code },
    { id: "region", label: "Region", minWidth: 150, render: (row) => row.regionLabel },
    {
      id: "facilities",
      label: "Facilities",
      align: "right",
      minWidth: 90,
      render: (row) => String(row.facilityCount),
    },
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
      id: "updated",
      label: "Updated (synthetic)",
      minWidth: 160,
      render: (row) => formatTimestamp(row.updatedAt),
    },
    {
      id: "actions",
      label: "Actions",
      align: "right",
      minWidth: 130,
      render: (row) => (
        <Stack direction="row" spacing={0.5} justifyContent="flex-end">
          <Tooltip title={`View ${row.name}`}>
            <IconButton
              size="small"
              aria-label={`View ${row.name}`}
              onClick={(event) => {
                event.stopPropagation();
                setSelectedHospital(row);
              }}
            >
              <VisibilityOutlinedIcon fontSize="small" />
            </IconButton>
          </Tooltip>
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
          <Tooltip
            title={row.status === "active" ? `Deactivate ${row.name}` : `Activate ${row.name}`}
          >
            <IconButton
              size="small"
              aria-label={
                row.status === "active" ? `Deactivate ${row.name}` : `Activate ${row.name}`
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

  const hasFilters = search.trim().length > 0 || statusFilter !== "all";

  return (
    <Stack spacing={2.5}>
      <MockDataBanner description="Showing synthetic tenant/hospital UI fixtures. Additions, edits, and status changes stay in memory only and reset on reload. No Rails API is connected." />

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
          searchLabel="Search hospitals"
          placeholder="Name, code, or region..."
          filters={
            <TextField
              select
              size="small"
              label="Status"
              value={statusFilter}
              onChange={(event) => {
                setStatusFilter(event.target.value as "all" | EntityStatus);
                setPage(1);
              }}
              sx={{ minWidth: 140 }}
            >
              <MenuItem value="all">All statuses</MenuItem>
              <MenuItem value="active">Active</MenuItem>
              <MenuItem value="inactive">Inactive</MenuItem>
            </TextField>
          }
          onReset={() => {
            setSearch("");
            setStatusFilter("all");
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
          Add Hospital
        </Button>
      </Stack>

      <DataTable
        ariaLabel="Hospitals listing"
        columns={columns}
        rows={paginatedHospitals}
        getRowId={(row) => row.id}
        onRowClick={(row) => setSelectedHospital(row)}
        emptyTitle="No hospitals match your filters"
        emptyDescription="Try clearing the search query or status filter, or add a synthetic preview record."
      />

      <PaginationBar
        page={page}
        perPage={perPage}
        totalCount={filteredHospitals.length}
        onPageChange={setPage}
        onPerPageChange={(next) => {
          setPerPage(next);
          setPage(1);
        }}
      />

      <ModuleScaffoldCard
        statusLabel="Synthetic UI implemented"
        phaseLabel="Phase 4 — Backend integration pending"
        purpose="Client-side listing, search, status filter, pagination, detail view, add/edit forms, and status confirmation dialog are ready to connect once verified Rails APIs exist."
        plannedCapabilities={[
          "Server-side pagination, search, sorting, and tenant-scoped filtering",
          "Facility and department sub-resource management",
          "Authoritative validation errors (422) and stale-update conflict handling (409)",
        ]}
        contractDependencies={[
          "Proposed (unverified): GET/PATCH /api/v1/tenant, /tenant/settings",
          "Proposed (unverified): CRUD /api/v1/facilities and /facilities/:id/departments",
          "Proposed (unverified): CRUD /api/v1/platform/tenants",
          "Open decision: tenant-versus-hospital terminology",
        ]}
      />

      <HospitalFormDialog
        open={formOpen}
        editingHospital={editingHospital}
        onClose={() => {
          setFormOpen(false);
          setEditingHospital(null);
        }}
        onSubmit={handleFormSubmit}
      />

      <HospitalDetailDialog
        hospital={selectedHospital}
        onClose={() => setSelectedHospital(null)}
        onEdit={handleOpenEdit}
        onToggleStatus={(hospital) => setToggleTarget(hospital)}
      />

      <ConfirmDialog
        open={Boolean(toggleTarget)}
        title={toggleTarget?.status === "active" ? "Deactivate hospital?" : "Activate hospital?"}
        description={
          toggleTarget
            ? `This updates "${toggleTarget.name}" in the local synthetic preview only. Real status changes will require server confirmation.`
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
