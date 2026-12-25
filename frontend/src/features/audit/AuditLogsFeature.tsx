import { useMemo, useState } from "react";
import { Alert, IconButton, MenuItem, Stack, TextField, Tooltip, Typography } from "@mui/material";
import VisibilityOutlinedIcon from "@mui/icons-material/VisibilityOutlined";
import { DataTable, type DataTableColumn } from "@/components/DataTable";
import { DateRangeFields } from "@/components/DateRangeFields";
import { EmptyState } from "@/components/EmptyState";
import { ErrorState } from "@/components/ErrorState";
import { FixturePreviewSelect, type FixturePreviewMode } from "@/components/FixturePreviewSelect";
import { LoadingState } from "@/components/LoadingState";
import { MockDataBanner } from "@/components/MockDataBanner";
import { ModuleScaffoldCard } from "@/components/ModuleScaffoldCard";
import { PaginationBar } from "@/components/PaginationBar";
import { SearchFilterBar } from "@/components/SearchFilterBar";
import { StatusBadge, type StatusTone } from "@/components/StatusBadge";
import type { AuditEventRecord, AuditEventResult } from "@/api/contracts";
import { isDateRangeInvalid } from "@/lib/dateRange";
import { formatTimestamp } from "@/lib/formatters";
import { SYNTHETIC_HOSPITALS } from "@/mocks/adminFixtures";
import { SYNTHETIC_AUDIT_EVENTS } from "@/mocks/operationalFixtures";
import { AuditEventDetailDialog } from "./AuditEventDetailDialog";
import { filterAuditEvents, type AuditSourceFilter } from "./filterAuditEvents";

const RESULT_META: Record<AuditEventResult, { label: string; tone: StatusTone }> = {
  succeeded: { label: "Succeeded", tone: "success" },
  denied: { label: "Denied", tone: "warning" },
  failed: { label: "Failed", tone: "error" },
};

const DESKTOP_UNAVAILABLE =
  "Desktop-originated audit events are not listed. No verified Rails ingestion contract exists, so clinical and local desktop events are not treated as available.";

export function AuditLogsFeature() {
  const [preview, setPreview] = useState<FixturePreviewMode>("records");
  const [search, setSearch] = useState("");
  const [eventType, setEventType] = useState("all");
  const [hospitalId, setHospitalId] = useState("all");
  const [result, setResult] = useState<"all" | AuditEventResult>("all");
  const [source, setSource] = useState<AuditSourceFilter>("all_listed");
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");
  const [page, setPage] = useState(1);
  const [perPage, setPerPage] = useState(10);
  const [selected, setSelected] = useState<AuditEventRecord | null>(null);

  const eventTypes = useMemo(
    () => Array.from(new Set(SYNTHETIC_AUDIT_EVENTS.map((event) => event.eventType))).sort(),
    [],
  );
  const rangeInvalid = isDateRangeInvalid(from, to);
  const showingRecords = preview === "records";
  const filtered = useMemo(
    () =>
      filterAuditEvents(showingRecords ? SYNTHETIC_AUDIT_EVENTS : [], {
        search,
        eventType,
        hospitalId,
        result,
        source,
        from,
        to,
      }),
    [showingRecords, search, eventType, hospitalId, result, source, from, to],
  );
  const pageRows = filtered.slice((page - 1) * perPage, page * perPage);
  const hasFilters =
    search.trim().length > 0 ||
    eventType !== "all" ||
    hospitalId !== "all" ||
    result !== "all" ||
    source !== "all_listed" ||
    from !== "" ||
    to !== "";

  const columns: readonly DataTableColumn<AuditEventRecord>[] = [
    {
      id: "when",
      label: "Timestamp",
      minWidth: 160,
      render: (row) => formatTimestamp(row.occurredAt),
    },
    { id: "actor", label: "Actor", minWidth: 170, render: (row) => row.actorLabel },
    { id: "hospital", label: "Hospital", minWidth: 180, render: (row) => row.hospitalName },
    { id: "type", label: "Event type", minWidth: 180, render: (row) => row.eventType },
    { id: "source", label: "Source", minWidth: 160, render: () => "Rails control plane" },
    {
      id: "result",
      label: "Result",
      minWidth: 110,
      render: (row) => (
        <StatusBadge label={RESULT_META[row.result].label} tone={RESULT_META[row.result].tone} />
      ),
    },
    {
      id: "actions",
      label: "Actions",
      align: "right",
      minWidth: 80,
      render: (row) => (
        <Tooltip title={`View ${row.eventType}`}>
          <IconButton
            size="small"
            aria-label={`View audit event ${row.id}`}
            onClick={(event) => {
              event.stopPropagation();
              setSelected(row);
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
      <MockDataBanner description="Audit rows are synthetic Rails control-plane fixtures. They are not a live audit trail, and desktop clinical events are not included." />
      <Alert severity="info" variant="outlined">
        {DESKTOP_UNAVAILABLE} Records shown here cannot be edited or deleted.
      </Alert>
      <FixturePreviewSelect
        value={preview}
        onChange={(mode) => {
          setPreview(mode);
          setPage(1);
        }}
      />

      {preview === "loading" ? <LoadingState message="Loading audit preview..." /> : null}
      {preview === "empty" ? (
        <EmptyState
          title="No audit events in this preview"
          description="An empty audit list is not proof that no administrative actions occurred."
        />
      ) : null}
      {preview === "unavailable" ? (
        <ErrorState
          title="Audit logs are unavailable"
          message="This preview stands in for a missing audit contract. No events were fetched from Rails."
          onRetry={() => setPreview("records")}
          retryLabel="Show synthetic records"
        />
      ) : null}

      {showingRecords ? (
        <>
          <SearchFilterBar
            searchValue={search}
            onSearchChange={(value) => {
              setSearch(value);
              setPage(1);
            }}
            searchLabel="Search audit logs"
            placeholder="Actor, event type, hospital, or summary..."
            filters={
              <Stack direction={{ xs: "column", lg: "row" }} spacing={1.5}>
                <TextField
                  select
                  size="small"
                  label="Event type"
                  value={eventType}
                  onChange={(event) => {
                    setEventType(event.target.value);
                    setPage(1);
                  }}
                  sx={{ minWidth: 200 }}
                >
                  <MenuItem value="all">All event types</MenuItem>
                  {eventTypes.map((type) => (
                    <MenuItem key={type} value={type}>
                      {type}
                    </MenuItem>
                  ))}
                </TextField>
                <TextField
                  select
                  size="small"
                  label="Hospital"
                  value={hospitalId}
                  onChange={(event) => {
                    setHospitalId(event.target.value);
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
                  label="Result"
                  value={result}
                  onChange={(event) => {
                    setResult(event.target.value as "all" | AuditEventResult);
                    setPage(1);
                  }}
                  sx={{ minWidth: 140 }}
                >
                  <MenuItem value="all">All results</MenuItem>
                  <MenuItem value="succeeded">Succeeded</MenuItem>
                  <MenuItem value="denied">Denied</MenuItem>
                  <MenuItem value="failed">Failed</MenuItem>
                </TextField>
                <TextField
                  select
                  size="small"
                  label="Event source"
                  value={source}
                  onChange={(event) => {
                    setSource(event.target.value as AuditSourceFilter);
                    setPage(1);
                  }}
                  sx={{ minWidth: 240 }}
                >
                  <MenuItem value="all_listed">All listed sources</MenuItem>
                  <MenuItem value="rails_control_plane">Rails control plane</MenuItem>
                  <MenuItem value="desktop_unavailable">
                    Desktop-originated (not available)
                  </MenuItem>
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
              setEventType("all");
              setHospitalId("all");
              setResult("all");
              setSource("all_listed");
              setFrom("");
              setTo("");
              setPage(1);
            }}
            resetDisabled={!hasFilters}
          />

          {rangeInvalid ? (
            <ErrorState
              title="Date range is invalid"
              message="Choose a start date on or before the end date. No audit rows are shown for an invalid range."
            />
          ) : source === "desktop_unavailable" ? (
            <EmptyState
              title="Desktop audit events are not available"
              description={DESKTOP_UNAVAILABLE}
            />
          ) : (
            <DataTable
              ariaLabel="Audit events"
              columns={columns}
              rows={pageRows}
              getRowId={(row) => row.id}
              onRowClick={setSelected}
              emptyTitle="No audit events match"
              emptyDescription="Adjust the actor search, event type, hospital, result, or date filters."
            />
          )}

          <PaginationBar
            page={page}
            perPage={perPage}
            totalCount={rangeInvalid || source === "desktop_unavailable" ? 0 : filtered.length}
            onPageChange={setPage}
            onPerPageChange={(next) => {
              setPerPage(next);
              setPage(1);
            }}
          />
          <Typography variant="caption" color="text.secondary">
            Search matches actor, event type, hospital, summary, and request reference. It does not
            search clinical payloads.
          </Typography>
        </>
      ) : null}

      <ModuleScaffoldCard
        statusLabel="Synthetic UI implemented"
        phaseLabel="Phase 7 — Backend integration pending"
        purpose="A read-only audit list distinguishes Rails control-plane fixtures from desktop events that are not available."
        plannedCapabilities={[
          "Server-scoped audit pagination, filters, and detail schema",
          "Explicit event-source metadata once desktop ingestion is contracted",
        ]}
        contractDependencies={[
          "Proposed (unverified): GET /api/v1/audit_logs with unspecified filters and detail",
          "Unresolved: desktop audit sync, redaction, retention, and portal visibility",
        ]}
        notes="No edit or delete action is exposed. Desktop events are not implied to be synchronized."
      />

      <AuditEventDetailDialog event={selected} onClose={() => setSelected(null)} />
    </Stack>
  );
}
