import { useMemo, useState } from "react";
import { IconButton, MenuItem, Stack, TextField, Tooltip } from "@mui/material";
import VisibilityOutlinedIcon from "@mui/icons-material/VisibilityOutlined";
import BlockIcon from "@mui/icons-material/Block";
import { DataTable, type DataTableColumn } from "@/components/DataTable";
import { SearchFilterBar } from "@/components/SearchFilterBar";
import { PaginationBar } from "@/components/PaginationBar";
import { StatusBadge, type StatusTone } from "@/components/StatusBadge";
import { ConfirmDialog } from "@/components/ConfirmDialog";
import { MockDataBanner } from "@/components/MockDataBanner";
import { ModuleScaffoldCard } from "@/components/ModuleScaffoldCard";
import { useNotification } from "@/app/providers/NotificationProvider";
import { SYNTHETIC_DEVICES, SYNTHETIC_HOSPITALS } from "@/mocks/adminFixtures";
import type { DeviceStatus, RegisteredDeviceRecord, SyncHealthState } from "@/api/contracts";
import { formatTimestamp } from "@/lib/formatters";
import { DeviceDetailDialog } from "./DeviceDetailDialog";

const DEVICE_STATUS_META: Record<DeviceStatus, { label: string; tone: StatusTone }> = {
  active: { label: "Active", tone: "success" },
  pending: { label: "Pending", tone: "warning" },
  revoked: { label: "Revoked", tone: "error" },
};

const SYNC_STATE_META: Record<SyncHealthState, { label: string; tone: StatusTone }> = {
  in_sync: { label: "In sync", tone: "success" },
  lagging: { label: "Lagging", tone: "warning" },
  conflict: { label: "Conflict", tone: "error" },
  unknown: { label: "Unknown", tone: "neutral" },
};

export function DevicesFeature() {
  const { notify } = useNotification();

  // In-memory synthetic preview state ONLY (never persisted to storage or backend).
  const [devices, setDevices] = useState<RegisteredDeviceRecord[]>(() => [...SYNTHETIC_DEVICES]);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<"all" | DeviceStatus>("all");
  const [hospitalFilter, setHospitalFilter] = useState<string>("all");
  const [page, setPage] = useState(1);
  const [perPage, setPerPage] = useState(10);

  const [selectedDevice, setSelectedDevice] = useState<RegisteredDeviceRecord | null>(null);
  const [revokeTarget, setRevokeTarget] = useState<RegisteredDeviceRecord | null>(null);

  const filteredDevices = useMemo(() => {
    const query = search.trim().toLowerCase();
    return devices.filter((device) => {
      if (statusFilter !== "all" && device.status !== statusFilter) {
        return false;
      }
      if (hospitalFilter !== "all" && device.hospitalId !== hospitalFilter) {
        return false;
      }
      if (!query) {
        return true;
      }
      return (
        device.deviceLabel.toLowerCase().includes(query) ||
        device.hospitalName.toLowerCase().includes(query) ||
        device.assignedUserLabel.toLowerCase().includes(query)
      );
    });
  }, [devices, search, statusFilter, hospitalFilter]);

  const paginatedDevices = useMemo(() => {
    const start = (page - 1) * perPage;
    return filteredDevices.slice(start, start + perPage);
  }, [filteredDevices, page, perPage]);

  const handleConfirmRevoke = () => {
    if (!revokeTarget) {
      return;
    }
    setDevices((prev) =>
      prev.map((item) =>
        item.id === revokeTarget.id ? { ...item, status: "revoked", syncState: "unknown" } : item,
      ),
    );
    if (selectedDevice?.id === revokeTarget.id) {
      setSelectedDevice((prev) =>
        prev ? { ...prev, status: "revoked", syncState: "unknown" } : null,
      );
    }
    notify(
      `Marked "${revokeTarget.deviceLabel}" as revoked in local synthetic preview (not persisted).`,
      "warning",
    );
    setRevokeTarget(null);
  };

  const columns: readonly DataTableColumn<RegisteredDeviceRecord>[] = [
    { id: "label", label: "Device", minWidth: 190, render: (row) => row.deviceLabel },
    {
      id: "hospital",
      label: "Hospital / Tenant",
      minWidth: 180,
      render: (row) => row.hospitalName,
    },
    { id: "user", label: "Assigned User", minWidth: 160, render: (row) => row.assignedUserLabel },
    {
      id: "status",
      label: "Status",
      minWidth: 100,
      render: (row) => (
        <StatusBadge
          label={DEVICE_STATUS_META[row.status].label}
          tone={DEVICE_STATUS_META[row.status].tone}
        />
      ),
    },
    {
      id: "sync",
      label: "Sync Status",
      minWidth: 110,
      render: (row) => (
        <StatusBadge
          label={SYNC_STATE_META[row.syncState].label}
          tone={SYNC_STATE_META[row.syncState].tone}
        />
      ),
    },
    {
      id: "lastSeen",
      label: "Last Seen (synthetic)",
      minWidth: 160,
      render: (row) => (row.lastSeenAt ? formatTimestamp(row.lastSeenAt) : "Never"),
    },
    {
      id: "actions",
      label: "Actions",
      align: "right",
      minWidth: 100,
      render: (row) => (
        <Stack direction="row" spacing={0.5} justifyContent="flex-end">
          <Tooltip title={`View ${row.deviceLabel}`}>
            <IconButton
              size="small"
              aria-label={`View ${row.deviceLabel}`}
              onClick={(event) => {
                event.stopPropagation();
                setSelectedDevice(row);
              }}
            >
              <VisibilityOutlinedIcon fontSize="small" />
            </IconButton>
          </Tooltip>
          {row.status !== "revoked" ? (
            <Tooltip title={`Revoke ${row.deviceLabel}`}>
              <IconButton
                size="small"
                color="error"
                aria-label={`Revoke ${row.deviceLabel}`}
                onClick={(event) => {
                  event.stopPropagation();
                  setRevokeTarget(row);
                }}
              >
                <BlockIcon fontSize="small" />
              </IconButton>
            </Tooltip>
          ) : null}
        </Stack>
      ),
    },
  ];

  const hasFilters = search.trim().length > 0 || statusFilter !== "all" || hospitalFilter !== "all";

  return (
    <Stack spacing={2.5}>
      <MockDataBanner description="Showing synthetic desktop device fixtures. Last-seen timestamps, sync statuses, and preview revocations are local UI state only — no Rails API is connected." />

      <SearchFilterBar
        searchValue={search}
        onSearchChange={(val) => {
          setSearch(val);
          setPage(1);
        }}
        searchLabel="Search devices"
        placeholder="Device label, hospital, or user..."
        filters={
          <Stack direction={{ xs: "column", sm: "row" }} spacing={1.5}>
            <TextField
              select
              size="small"
              label="Status"
              value={statusFilter}
              onChange={(event) => {
                setStatusFilter(event.target.value as "all" | DeviceStatus);
                setPage(1);
              }}
              sx={{ minWidth: 135 }}
            >
              <MenuItem value="all">All statuses</MenuItem>
              <MenuItem value="active">Active</MenuItem>
              <MenuItem value="pending">Pending</MenuItem>
              <MenuItem value="revoked">Revoked</MenuItem>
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

      <DataTable
        ariaLabel="Registered devices listing"
        columns={columns}
        rows={paginatedDevices}
        getRowId={(row) => row.id}
        onRowClick={(row) => setSelectedDevice(row)}
        emptyTitle="No devices match your filters"
        emptyDescription="Clear the search query or status/hospital filters to see synthetic preview devices."
      />

      <PaginationBar
        page={page}
        perPage={perPage}
        totalCount={filteredDevices.length}
        onPageChange={setPage}
        onPerPageChange={(next) => {
          setPerPage(next);
          setPage(1);
        }}
      />

      <ModuleScaffoldCard
        statusLabel="Synthetic UI implemented"
        phaseLabel="Phase 6 — Backend integration pending"
        purpose="Device listing, search, status/hospital filters, detail view, sync/license status presentation, and preview revocation confirmation are implemented."
        plannedCapabilities={[
          "Server-backed tenant-scoped device registry with real epoch/license metadata",
          "Server-confirmed device revocation with required MFA/reauthentication",
          "One-time activation-code generation only if contracted by OpenAPI",
        ]}
        contractDependencies={[
          "Proposed (unverified): GET /api/v1/devices, POST /devices/:id/revoke",
          "Proposed (unverified): POST /api/v1/activation_codes, GET /api/v1/license",
          "Confirmed MFA/reauthentication policy for revocation",
        ]}
        notes="Browser portal never activates devices or handles Ed25519 signing keys."
      />

      <DeviceDetailDialog
        device={selectedDevice}
        onClose={() => setSelectedDevice(null)}
        onRequestRevoke={(device) => setRevokeTarget(device)}
      />

      <ConfirmDialog
        open={Boolean(revokeTarget)}
        title="Revoke device (preview)?"
        description={
          revokeTarget
            ? `This marks "${revokeTarget.deviceLabel}" as revoked in the local synthetic preview only. Real device revocation must be server-confirmed and follow backend MFA/reauthentication policy.`
            : ""
        }
        confirmLabel="Revoke (preview)"
        tone="danger"
        onConfirm={handleConfirmRevoke}
        onCancel={() => setRevokeTarget(null)}
      />
    </Stack>
  );
}
