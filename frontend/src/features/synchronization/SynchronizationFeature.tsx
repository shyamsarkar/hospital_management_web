import { useMemo, useState } from "react";
import { Grid, IconButton, MenuItem, Stack, TextField, Tooltip, Typography } from "@mui/material";
import VisibilityOutlinedIcon from "@mui/icons-material/VisibilityOutlined";
import { DataTable, type DataTableColumn } from "@/components/DataTable";
import { DateRangeFields } from "@/components/DateRangeFields";
import { EmptyState } from "@/components/EmptyState";
import { ErrorState } from "@/components/ErrorState";
import { FixturePreviewSelect, type FixturePreviewMode } from "@/components/FixturePreviewSelect";
import { LoadingState } from "@/components/LoadingState";
import { MetricSummaryCard } from "@/components/MetricSummaryCard";
import { MockDataBanner } from "@/components/MockDataBanner";
import { ModuleScaffoldCard } from "@/components/ModuleScaffoldCard";
import { PaginationBar } from "@/components/PaginationBar";
import { SearchFilterBar } from "@/components/SearchFilterBar";
import { StatusBadge } from "@/components/StatusBadge";
import { SYNTHETIC_DEVICES, SYNTHETIC_HOSPITALS } from "@/mocks/adminFixtures";
import {
  SYNTHETIC_DEVICE_CONNECTIONS,
  SYNTHETIC_SYNC_OPERATIONS,
} from "@/mocks/operationalFixtures";
import { formatTimestamp } from "@/lib/formatters";
import { isDateRangeInvalid } from "@/lib/dateRange";
import type { SyncOperationRecord, SyncOperationStatus } from "@/api/contracts";
import { DeviceSyncDetailDialog } from "./DeviceSyncDetailDialog";
import { SyncRecordDetailDialog } from "./SyncRecordDetailDialog";
import {
  CONNECTION_LABEL,
  OPERATION_STATUS_LABEL,
  OVERALL_SYNC_LABEL,
  RETRY_LABEL,
} from "./syncLabels";
import {
  buildDeviceSyncRows,
  filterSyncOperations,
  summarizeSynchronization,
  type DeviceSyncRow,
} from "./syncSummary";

export function SynchronizationFeature() {
  const [preview, setPreview] = useState<FixturePreviewMode>("records");
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<"all" | SyncOperationStatus>("all");
  const [hospitalFilter, setHospitalFilter] = useState("all");
  const [deviceFilter, setDeviceFilter] = useState("all");
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");
  const [page, setPage] = useState(1);
  const [perPage, setPerPage] = useState(10);
  const [selectedDevice, setSelectedDevice] = useState<DeviceSyncRow | null>(null);
  const [selectedRecord, setSelectedRecord] = useState<SyncOperationRecord | null>(null);

  const rangeInvalid = isDateRangeInvalid(from, to);
  const showingRecords = preview === "records";

  const deviceRows = useMemo(
    () =>
      showingRecords
        ? buildDeviceSyncRows(
            SYNTHETIC_DEVICES,
            SYNTHETIC_SYNC_OPERATIONS,
            SYNTHETIC_DEVICE_CONNECTIONS,
          )
        : [],
    [showingRecords],
  );
  const summary = useMemo(
    () => summarizeSynchronization(deviceRows, showingRecords ? SYNTHETIC_SYNC_OPERATIONS : []),
    [deviceRows, showingRecords],
  );
  const recent = useMemo(
    () =>
      filterSyncOperations(showingRecords ? SYNTHETIC_SYNC_OPERATIONS : [], {
        search: "",
        status: "all",
        hospitalId: "all",
        deviceId: "all",
        from: "",
        to: "",
      }).slice(0, 5),
    [showingRecords],
  );
  const history = useMemo(
    () =>
      filterSyncOperations(showingRecords ? SYNTHETIC_SYNC_OPERATIONS : [], {
        search,
        status: statusFilter,
        hospitalId: hospitalFilter,
        deviceId: deviceFilter,
        from,
        to,
      }),
    [showingRecords, search, statusFilter, hospitalFilter, deviceFilter, from, to],
  );
  const pageRows = history.slice((page - 1) * perPage, page * perPage);
  const overall = OVERALL_SYNC_LABEL[summary.overall];
  const hasFilters =
    search.trim().length > 0 ||
    statusFilter !== "all" ||
    hospitalFilter !== "all" ||
    deviceFilter !== "all" ||
    from !== "" ||
    to !== "";

  const deviceColumns: readonly DataTableColumn<DeviceSyncRow>[] = [
    { id: "device", label: "Device", minWidth: 180, render: (row) => row.deviceLabel },
    { id: "hospital", label: "Hospital", minWidth: 170, render: (row) => row.hospitalName },
    {
      id: "connection",
      label: "Connection",
      minWidth: 130,
      render: (row) => (
        <StatusBadge
          label={CONNECTION_LABEL[row.connection].label}
          tone={CONNECTION_LABEL[row.connection].tone}
        />
      ),
    },
    {
      id: "lastSeen",
      label: "Last seen",
      minWidth: 150,
      render: (row) => (row.lastSeenAt ? formatTimestamp(row.lastSeenAt) : "Not reported"),
    },
    {
      id: "lastSuccess",
      label: "Last success",
      minWidth: 150,
      render: (row) =>
        row.lastSuccessfulSyncAt ? formatTimestamp(row.lastSuccessfulSyncAt) : "None recorded",
    },
    { id: "pending", label: "Pending", minWidth: 90, render: (row) => String(row.pendingCount) },
    { id: "failed", label: "Failed", minWidth: 90, render: (row) => String(row.failedCount) },
    {
      id: "actions",
      label: "Actions",
      align: "right",
      minWidth: 80,
      render: (row) => (
        <Tooltip title={`View synchronization for ${row.deviceLabel}`}>
          <IconButton
            size="small"
            aria-label={`View synchronization for ${row.deviceLabel}`}
            onClick={(event) => {
              event.stopPropagation();
              setSelectedDevice(row);
            }}
          >
            <VisibilityOutlinedIcon fontSize="small" />
          </IconButton>
        </Tooltip>
      ),
    },
  ];

  const historyColumns: readonly DataTableColumn<SyncOperationRecord>[] = [
    {
      id: "when",
      label: "Started",
      minWidth: 150,
      render: (row) => formatTimestamp(row.startedAt),
    },
    { id: "device", label: "Device", minWidth: 170, render: (row) => row.deviceLabel },
    { id: "hospital", label: "Hospital", minWidth: 160, render: (row) => row.hospitalName },
    { id: "operation", label: "Operation", minWidth: 240, render: (row) => row.operationLabel },
    {
      id: "status",
      label: "Status",
      minWidth: 110,
      render: (row) => (
        <StatusBadge
          label={OPERATION_STATUS_LABEL[row.status].label}
          tone={OPERATION_STATUS_LABEL[row.status].tone}
        />
      ),
    },
    {
      id: "retry",
      label: "Retry status",
      minWidth: 180,
      render: (row) => RETRY_LABEL[row.retryPresentation],
    },
    {
      id: "actions",
      label: "Actions",
      align: "right",
      minWidth: 80,
      render: (row) => (
        <Tooltip title={`View ${row.operationLabel}`}>
          <IconButton
            size="small"
            aria-label={`View ${row.operationLabel}`}
            onClick={(event) => {
              event.stopPropagation();
              setSelectedRecord(row);
            }}
          >
            <VisibilityOutlinedIcon fontSize="small" />
          </IconButton>
        </Tooltip>
      ),
    },
  ];

  return (
    <Stack spacing={2.5}>
      <MockDataBanner description="Synchronization counts, device connections, and history rows are synthetic fixtures. They are not live Rails telemetry, and this screen does not run or retry synchronization." />
      <FixturePreviewSelect
        value={preview}
        onChange={(mode) => {
          setPreview(mode);
          setPage(1);
        }}
      />

      {preview === "loading" ? <LoadingState message="Loading synchronization preview..." /> : null}
      {preview === "empty" ? (
        <EmptyState
          title="No synchronization telemetry in this preview"
          description="An empty result is not a healthy synchronization state. Connect a verified sync-status contract before treating missing rows as success."
        />
      ) : null}
      {preview === "unavailable" ? (
        <ErrorState
          title="Synchronization telemetry is unavailable"
          message="This preview stands in for stale or unreachable telemetry. Absence of data is not treated as healthy, and no retry was sent."
          onRetry={() => setPreview("records")}
          retryLabel="Show synthetic records"
        />
      ) : null}

      {showingRecords ? (
        <>
          <Grid container spacing={2} aria-label="Synchronization summary">
            <Grid size={{ xs: 12, sm: 6, lg: 4 }}>
              <MetricSummaryCard
                label="Overall synchronization status"
                value={overall.label}
                note={overall.note}
              />
            </Grid>
            <Grid size={{ xs: 12, sm: 6, lg: 4 }}>
              <MetricSummaryCard
                label="Connected devices"
                value={String(summary.connected)}
                note="Synthetic connection flag. Not a live socket."
              />
            </Grid>
            <Grid size={{ xs: 12, sm: 6, lg: 4 }}>
              <MetricSummaryCard
                label="Disconnected devices"
                value={String(summary.disconnected)}
                note={`${summary.unknownConnection} device connection${summary.unknownConnection === 1 ? "" : "s"} unknown. Unknown is not healthy.`}
              />
            </Grid>
            <Grid size={{ xs: 12, sm: 6, lg: 4 }}>
              <MetricSummaryCard
                label="Pending synchronization count"
                value={String(summary.pending)}
                note="Queued in this fixture only."
              />
            </Grid>
            <Grid size={{ xs: 12, sm: 6, lg: 4 }}>
              <MetricSummaryCard
                label="Failed synchronization count"
                value={String(summary.failed)}
                note="Failed rows stay visible in history."
              />
            </Grid>
            <Grid size={{ xs: 12, sm: 6, lg: 4 }}>
              <MetricSummaryCard
                label="Last successful synchronization"
                value={
                  summary.lastSuccessfulAt
                    ? formatTimestamp(summary.lastSuccessfulAt)
                    : "None recorded"
                }
                note="Synthetic timestamp. Timezone policy is still pending."
              />
            </Grid>
          </Grid>

          <Stack spacing={1.5} component="section" aria-label="Device synchronization">
            <Typography variant="h2" component="h2">
              Device synchronization
            </Typography>
            <DataTable
              ariaLabel="Device synchronization details"
              columns={deviceColumns}
              rows={deviceRows}
              getRowId={(row) => row.id}
              onRowClick={setSelectedDevice}
              emptyTitle="No devices in this preview"
              emptyDescription="Device synchronization details appear when synthetic device fixtures are loaded."
            />
          </Stack>

          <Stack spacing={1.5} component="section" aria-label="Recent synchronization activity">
            <Typography variant="h2" component="h2">
              Recent synchronization activity
            </Typography>
            <DataTable
              ariaLabel="Recent synchronization activity"
              columns={historyColumns}
              rows={recent}
              getRowId={(row) => row.id}
              onRowClick={setSelectedRecord}
              emptyTitle="No recent synchronization activity"
              emptyDescription="Recent activity uses the same synthetic operations as history."
            />
          </Stack>

          <Stack spacing={1.5} component="section" aria-label="Synchronization history">
            <Typography variant="h2" component="h2">
              Synchronization history
            </Typography>
            <SearchFilterBar
              searchValue={search}
              onSearchChange={(value) => {
                setSearch(value);
                setPage(1);
              }}
              searchLabel="Search history"
              placeholder="Operation, device, hospital, or error..."
              filters={
                <Stack direction={{ xs: "column", lg: "row" }} spacing={1.5}>
                  <TextField
                    select
                    size="small"
                    label="Status"
                    value={statusFilter}
                    onChange={(event) => {
                      setStatusFilter(event.target.value as "all" | SyncOperationStatus);
                      setPage(1);
                    }}
                    sx={{ minWidth: 140 }}
                  >
                    <MenuItem value="all">All statuses</MenuItem>
                    <MenuItem value="pending">Pending</MenuItem>
                    <MenuItem value="succeeded">Succeeded</MenuItem>
                    <MenuItem value="failed">Failed</MenuItem>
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
                    sx={{ minWidth: 180 }}
                  >
                    <MenuItem value="all">All hospitals</MenuItem>
                    {SYNTHETIC_HOSPITALS.map((hospital) => (
                      <MenuItem key={hospital.id} value={hospital.id}>
                        {hospital.name}
                      </MenuItem>
                    ))}
                  </TextField>
                  <TextField
                    select
                    size="small"
                    label="Device"
                    value={deviceFilter}
                    onChange={(event) => {
                      setDeviceFilter(event.target.value);
                      setPage(1);
                    }}
                    sx={{ minWidth: 190 }}
                  >
                    <MenuItem value="all">All devices</MenuItem>
                    {SYNTHETIC_DEVICES.map((device) => (
                      <MenuItem key={device.id} value={device.id}>
                        {device.deviceLabel}
                      </MenuItem>
                    ))}
                  </TextField>
                  <DateRangeFields
                    from={from}
                    to={to}
                    onFromChange={(value) => {
                      setFrom(value);
                      setPage(1);
                    }}
                    onToChange={(value) => {
                      setTo(value);
                      setPage(1);
                    }}
                  />
                </Stack>
              }
              onReset={() => {
                setSearch("");
                setStatusFilter("all");
                setHospitalFilter("all");
                setDeviceFilter("all");
                setFrom("");
                setTo("");
                setPage(1);
              }}
              resetDisabled={!hasFilters}
            />

            {rangeInvalid ? (
              <ErrorState
                title="Date range is invalid"
                message="Choose a start date on or before the end date. No history rows are shown for an invalid range."
              />
            ) : (
              <DataTable
                ariaLabel="Synchronization history"
                columns={historyColumns}
                rows={pageRows}
                getRowId={(row) => row.id}
                onRowClick={setSelectedRecord}
                emptyTitle="No synchronization records match"
                emptyDescription="Adjust the search, status, hospital, device, or date filters."
              />
            )}
            <PaginationBar
              page={page}
              perPage={perPage}
              totalCount={rangeInvalid ? 0 : history.length}
              onPageChange={setPage}
              onPerPageChange={(next) => {
                setPerPage(next);
                setPage(1);
              }}
            />
          </Stack>
        </>
      ) : null}

      <ModuleScaffoldCard
        statusLabel="Synthetic UI implemented"
        phaseLabel="Phase 6 — Backend integration pending"
        purpose="Administrative synchronization monitoring is a read-only preview of status, device detail, history, and error copy."
        plannedCapabilities={[
          "Server-reported sync status with a real as-of timestamp",
          "Snapshot and restore-request history once those read contracts exist",
          "Server-defined conflict summaries without clinical payloads",
        ]}
        contractDependencies={[
          "Proposed (unverified): GET /api/v1/sync/status, /backups/snapshots, /backup_health",
          "Missing contract: restore history, conflict detail, and safe retry semantics",
        ]}
        notes="Snapshot history is not rendered. No portal retry, replay, or sync execution is implemented."
      />

      <DeviceSyncDetailDialog
        row={selectedDevice}
        operations={SYNTHETIC_SYNC_OPERATIONS}
        onClose={() => setSelectedDevice(null)}
        onShowInHistory={(deviceId) => {
          setDeviceFilter(deviceId);
          setStatusFilter("all");
          setSearch("");
          setHospitalFilter("all");
          setFrom("");
          setTo("");
          setPage(1);
          setSelectedDevice(null);
        }}
      />
      <SyncRecordDetailDialog record={selectedRecord} onClose={() => setSelectedRecord(null)} />
    </Stack>
  );
}
