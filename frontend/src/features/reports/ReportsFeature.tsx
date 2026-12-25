import { useMemo, useState } from "react";
import { Grid, Stack, Tab, Tabs, Typography } from "@mui/material";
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
import { StatusBadge, type StatusTone } from "@/components/StatusBadge";
import type { DeviceConnectionState, SyncOperationRecord } from "@/api/contracts";
import { isDateRangeInvalid } from "@/lib/dateRange";
import { formatTimestamp } from "@/lib/formatters";
import { SYNTHETIC_DEVICES, SYNTHETIC_HOSPITALS, SYNTHETIC_USERS } from "@/mocks/adminFixtures";
import {
  SYNTHETIC_AUDIT_EVENTS,
  SYNTHETIC_DEVICE_CONNECTIONS,
  SYNTHETIC_SYNC_OPERATIONS,
} from "@/mocks/operationalFixtures";
import { filterSyncOperations } from "@/features/synchronization/syncSummary";
import {
  buildDeviceActivityRows,
  buildHospitalReportRows,
  buildUserActivityRows,
  filterReportRows,
  type DeviceActivityRow,
  type HospitalReportRow,
  type UserActivityRow,
} from "./reportSummaries";

type ReportTab = "summary" | "hospitals" | "users" | "devices" | "sync";

const CONNECTION_META: Record<DeviceConnectionState, { label: string; tone: StatusTone }> = {
  connected: { label: "Connected", tone: "success" },
  disconnected: { label: "Disconnected", tone: "warning" },
  unknown: { label: "Unknown", tone: "neutral" },
};

export function ReportsFeature() {
  const [preview, setPreview] = useState<FixturePreviewMode>("records");
  const [tab, setTab] = useState<ReportTab>("summary");
  const [search, setSearch] = useState("");
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");
  const [page, setPage] = useState(1);
  const [perPage, setPerPage] = useState(10);

  const showingRecords = preview === "records";
  const rangeInvalid = isDateRangeInvalid(from, to);
  const source = useMemo(
    () => ({
      hospitals: showingRecords ? SYNTHETIC_HOSPITALS : [],
      users: showingRecords ? SYNTHETIC_USERS : [],
      devices: showingRecords ? SYNTHETIC_DEVICES : [],
      operations: showingRecords ? SYNTHETIC_SYNC_OPERATIONS : [],
      auditEvents: showingRecords ? SYNTHETIC_AUDIT_EVENTS : [],
      connections: SYNTHETIC_DEVICE_CONNECTIONS,
      from: rangeInvalid ? "" : from,
      to: rangeInvalid ? "" : to,
    }),
    [showingRecords, from, to, rangeInvalid],
  );

  const hospitalRows = useMemo(() => buildHospitalReportRows(source), [source]);
  const userRows = useMemo(() => buildUserActivityRows(source), [source]);
  const deviceRows = useMemo(() => buildDeviceActivityRows(source), [source]);
  const syncRows = useMemo(
    () =>
      filterSyncOperations(source.operations, {
        search: "",
        status: "all",
        hospitalId: "all",
        deviceId: "all",
        from: source.from,
        to: source.to,
      }),
    [source],
  );

  const visibleHospitals = filterReportRows(
    hospitalRows,
    search,
    (row) => `${row.hospitalName} ${row.status}`,
  );
  const visibleUsers = filterReportRows(
    userRows,
    search,
    (row) => `${row.displayName} ${row.hospitalName}`,
  );
  const visibleDevices = filterReportRows(
    deviceRows,
    search,
    (row) => `${row.deviceLabel} ${row.hospitalName}`,
  );
  const visibleSync = filterReportRows(
    syncRows,
    search,
    (row) => `${row.operationLabel} ${row.deviceLabel} ${row.hospitalName} ${row.status}`,
  );

  const activeRows =
    tab === "hospitals"
      ? visibleHospitals
      : tab === "users"
        ? visibleUsers
        : tab === "devices"
          ? visibleDevices
          : tab === "sync"
            ? visibleSync
            : [];
  const pageRows = activeRows.slice((page - 1) * perPage, page * perPage);
  const summaryEmpty =
    hospitalRows.length + userRows.length + deviceRows.length + syncRows.length === 0;
  const failedSync = syncRows.filter((row) => row.status === "failed").length;

  const hospitalColumns: readonly DataTableColumn<HospitalReportRow>[] = [
    { id: "hospital", label: "Hospital", minWidth: 190, render: (row) => row.hospitalName },
    {
      id: "status",
      label: "Status",
      minWidth: 110,
      render: (row) => (
        <StatusBadge
          label={row.status === "active" ? "Active" : "Inactive"}
          tone={row.status === "active" ? "success" : "neutral"}
        />
      ),
    },
    {
      id: "users",
      label: "Users in range",
      minWidth: 120,
      render: (row) => String(row.usersInRange),
    },
    {
      id: "devices",
      label: "Devices in range",
      minWidth: 130,
      render: (row) => String(row.devicesInRange),
    },
    {
      id: "pending",
      label: "Pending sync",
      minWidth: 120,
      render: (row) => String(row.pendingSync),
    },
    { id: "failed", label: "Failed sync", minWidth: 110, render: (row) => String(row.failedSync) },
  ];

  const userColumns: readonly DataTableColumn<UserActivityRow>[] = [
    { id: "user", label: "User", minWidth: 180, render: (row) => row.displayName },
    { id: "hospital", label: "Hospital", minWidth: 180, render: (row) => row.hospitalName },
    {
      id: "status",
      label: "Status",
      minWidth: 110,
      render: (row) => (
        <StatusBadge
          label={row.status === "active" ? "Active" : "Inactive"}
          tone={row.status === "active" ? "success" : "neutral"}
        />
      ),
    },
    {
      id: "lastActive",
      label: "Last active",
      minWidth: 160,
      render: (row) => (row.lastActiveAt ? formatTimestamp(row.lastActiveAt) : "Not reported"),
    },
    {
      id: "events",
      label: "Control-plane events",
      minWidth: 160,
      render: (row) => String(row.controlPlaneEvents),
    },
  ];

  const deviceColumns: readonly DataTableColumn<DeviceActivityRow>[] = [
    { id: "device", label: "Device", minWidth: 180, render: (row) => row.deviceLabel },
    { id: "hospital", label: "Hospital", minWidth: 180, render: (row) => row.hospitalName },
    {
      id: "connection",
      label: "Connection",
      minWidth: 130,
      render: (row) => (
        <StatusBadge
          label={CONNECTION_META[row.connection].label}
          tone={CONNECTION_META[row.connection].tone}
        />
      ),
    },
    {
      id: "operations",
      label: "Operations in range",
      minWidth: 150,
      render: (row) => String(row.operationsInRange),
    },
    { id: "failed", label: "Failed", minWidth: 90, render: (row) => String(row.failedInRange) },
    {
      id: "seen",
      label: "Last seen",
      minWidth: 150,
      render: (row) => (row.lastSeenAt ? formatTimestamp(row.lastSeenAt) : "Not reported"),
    },
  ];

  const syncColumns: readonly DataTableColumn<SyncOperationRecord>[] = [
    {
      id: "when",
      label: "Started",
      minWidth: 150,
      render: (row) => formatTimestamp(row.startedAt),
    },
    { id: "device", label: "Device", minWidth: 170, render: (row) => row.deviceLabel },
    { id: "hospital", label: "Hospital", minWidth: 170, render: (row) => row.hospitalName },
    { id: "operation", label: "Operation", minWidth: 240, render: (row) => row.operationLabel },
    {
      id: "status",
      label: "Status",
      minWidth: 110,
      render: (row) => (
        <StatusBadge
          label={
            row.status === "succeeded"
              ? "Succeeded"
              : row.status === "failed"
                ? "Failed"
                : "Pending"
          }
          tone={
            row.status === "succeeded" ? "success" : row.status === "failed" ? "error" : "warning"
          }
        />
      ),
    },
  ];

  const resetPage = () => setPage(1);

  return (
    <Stack spacing={2.5}>
      <MockDataBanner description="Report figures are counted from synthetic administrative fixtures. They are not live aggregates, clinical statistics, or an export." />
      <Typography variant="body2" color="text.secondary">
        Export is unavailable until an approved report export endpoint and policy exist.
      </Typography>
      <FixturePreviewSelect
        value={preview}
        onChange={(mode) => {
          setPreview(mode);
          resetPage();
        }}
      />

      {preview === "loading" ? <LoadingState message="Loading report preview..." /> : null}
      {preview === "empty" ? (
        <EmptyState
          title="No report rows in this preview"
          description="An empty administrative report is not evidence that hospitals, users, or devices are healthy."
        />
      ) : null}
      {preview === "unavailable" ? (
        <ErrorState
          title="Reports are unavailable"
          message="This preview stands in for a missing report contract. No report was generated against an API."
          onRetry={() => setPreview("records")}
          retryLabel="Show synthetic records"
        />
      ) : null}

      {showingRecords ? (
        <>
          <Stack
            direction={{ xs: "column", md: "row" }}
            spacing={1.5}
            alignItems={{ md: "center" }}
          >
            <DateRangeFields
              from={from}
              to={to}
              onFromChange={(value) => {
                setFrom(value);
                resetPage();
              }}
              onToChange={(value) => {
                setTo(value);
                resetPage();
              }}
            />
            <Typography variant="caption" color="text.secondary">
              Date filters use the UTC calendar day of each synthetic timestamp.
            </Typography>
          </Stack>

          {rangeInvalid ? (
            <ErrorState
              title="Date range is invalid"
              message="Choose a start date on or before the end date before reading report counts."
            />
          ) : (
            <>
              <Tabs
                value={tab}
                onChange={(_event, value: ReportTab) => {
                  setTab(value);
                  setSearch("");
                  resetPage();
                }}
                variant="scrollable"
                allowScrollButtonsMobile
                aria-label="Report sections"
              >
                <Tab value="summary" label="Summary" />
                <Tab value="hospitals" label="Hospitals" />
                <Tab value="users" label="User activity" />
                <Tab value="devices" label="Device activity" />
                <Tab value="sync" label="Synchronization" />
              </Tabs>

              {tab === "summary" ? (
                summaryEmpty ? (
                  <EmptyState
                    title="No administrative activity in this date range"
                    description="Hospital, user, device, and synchronization summaries are empty for the selected synthetic dates."
                  />
                ) : (
                  <Grid container spacing={2}>
                    <Grid size={{ xs: 12, sm: 6, lg: 4 }}>
                      <MetricSummaryCard
                        label="Hospitals in range"
                        value={String(hospitalRows.length)}
                        note="Administrative tenants only."
                      />
                    </Grid>
                    <Grid size={{ xs: 12, sm: 6, lg: 4 }}>
                      <MetricSummaryCard
                        label="Users in range"
                        value={String(userRows.length)}
                        note="Portal membership activity, not clinical usage."
                      />
                    </Grid>
                    <Grid size={{ xs: 12, sm: 6, lg: 4 }}>
                      <MetricSummaryCard
                        label="Devices in range"
                        value={String(deviceRows.length)}
                        note="Registered desktop devices in the fixture."
                      />
                    </Grid>
                    <Grid size={{ xs: 12, sm: 6, lg: 4 }}>
                      <MetricSummaryCard
                        label="Synchronization operations"
                        value={String(syncRows.length)}
                        note="Control-plane metadata operations only."
                      />
                    </Grid>
                    <Grid size={{ xs: 12, sm: 6, lg: 4 }}>
                      <MetricSummaryCard
                        label="Failed synchronization operations"
                        value={String(failedSync)}
                        note="Included so failures are not hidden by the summary."
                      />
                    </Grid>
                  </Grid>
                )
              ) : (
                <Stack spacing={1.5}>
                  <SearchFilterBar
                    searchValue={search}
                    onSearchChange={(value) => {
                      setSearch(value);
                      resetPage();
                    }}
                    searchLabel="Search report"
                    placeholder="Search the active report..."
                    onReset={() => {
                      setSearch("");
                      resetPage();
                    }}
                    resetDisabled={search.trim().length === 0}
                  />
                  {tab === "hospitals" ? (
                    <DataTable
                      ariaLabel="Hospital summaries"
                      columns={hospitalColumns}
                      rows={pageRows as HospitalReportRow[]}
                      getRowId={(row) => row.hospitalId}
                      emptyTitle="No hospitals match"
                      emptyDescription="Try another search or widen the synthetic date range."
                    />
                  ) : null}
                  {tab === "users" ? (
                    <DataTable
                      ariaLabel="User activity summaries"
                      columns={userColumns}
                      rows={pageRows as UserActivityRow[]}
                      getRowId={(row) => row.userId}
                      emptyTitle="No users match"
                      emptyDescription="Try another search or widen the synthetic date range."
                    />
                  ) : null}
                  {tab === "devices" ? (
                    <DataTable
                      ariaLabel="Device activity summaries"
                      columns={deviceColumns}
                      rows={pageRows as DeviceActivityRow[]}
                      getRowId={(row) => row.deviceId}
                      emptyTitle="No devices match"
                      emptyDescription="Try another search or widen the synthetic date range."
                    />
                  ) : null}
                  {tab === "sync" ? (
                    <DataTable
                      ariaLabel="Synchronization report"
                      columns={syncColumns}
                      rows={pageRows as SyncOperationRecord[]}
                      getRowId={(row) => row.id}
                      emptyTitle="No synchronization rows match"
                      emptyDescription="Try another search or widen the synthetic date range."
                    />
                  ) : null}
                  <PaginationBar
                    page={page}
                    perPage={perPage}
                    totalCount={activeRows.length}
                    onPageChange={setPage}
                    onPerPageChange={(next) => {
                      setPerPage(next);
                      resetPage();
                    }}
                  />
                </Stack>
              )}
            </>
          )}
        </>
      ) : null}

      <ModuleScaffoldCard
        statusLabel="Synthetic UI implemented"
        phaseLabel="Phase 7 — Backend integration pending"
        purpose="Administrative summaries for hospitals, portal users, devices, and synchronization are rendered from local fixtures."
        plannedCapabilities={[
          "Server-defined aggregate reports with an as-of timestamp",
          "Export only after an endpoint and retention policy are approved",
        ]}
        contractDependencies={[
          "Missing contract: dedicated user, hospital, device, and sync report endpoints",
          "Proposed candidate inputs remain unverified: /devices, /sync/status, /audit_logs",
        ]}
        notes="Clinical statistics stay in the desktop application. This portal does not generate them."
      />
    </Stack>
  );
}
