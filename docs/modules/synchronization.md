# Module: Synchronization monitoring

**Purpose:** Read backend-reported desktop sync, snapshot, restore and conflict health without executing clinical sync in the browser.

**Allowed roles:** Tenant administrators with sync/backup visibility; platform administrators only for explicitly allowed metadata.

**Screens:** Device/facility status, last sync time/sequence, pending or failed operation summaries, lag severity, conflict summary, snapshot history and restore-request history where contract exposes them.

**API dependency:** Proposed `GET /api/v1/sync/status`, `GET /backups/snapshots`, `GET /backup_health`. Restore history and conflict detail read endpoints are not specified. The desktop/API reference documents sync ingest/replay and restore writes; do not expose desktop-only operations as portal functions.

**Expected data:** Last synced sequence/time, oldest unsynced time, current device epoch, severity, snapshot age/size/verification, and backend-defined failure/conflict summaries. Avoid clinical payloads.

**Validation:** Date filters, page size and device/facility filters must follow OpenAPI. No client-authored sequence or tenant value is trusted.

**Errors:** Stale/unavailable telemetry, forbidden, not found, network failure, backend processing failure. Preserve an “as of” timestamp and avoid interpreting absence as healthy.

**Acceptance:** Status is clearly timestamped and sourced from API; failed/conflict states are not hidden; no clinical payload is displayed or logged; empty and stale data are distinct.

**Current implementation status (2026-12-23):** Read-only synthetic UI preview implemented in `frontend/src/features/synchronization/` (overall/connection/pending/failed summary cards that treat empty telemetry as "no telemetry", device synchronization table, recent activity, filterable and paginated history with status/hospital/device/date-range filters, device and record detail dialogs with explicit no-retry notices, selectable loading/empty/unavailable preview states, `MockDataBanner`). Snapshot history, restore-request history, conflict detail and any live telemetry remain pending backend contracts; no server-backed acceptance criterion is met.
