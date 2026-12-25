# Module: Dashboard

**Purpose:** Summarize authorized hospital/tenant and device operations from actual backend data.

**Allowed roles:** Tenant users with dashboard/statistics permissions; platform overview only for explicitly authorized platform administrators.

**Screens:** Tenant overview with hospital/facility, user and device statistics where available; synchronization overview; recent activity; charts/reports. Render only metrics returned by backend.

**API dependency:** No dashboard aggregate endpoint is specified. Candidate source data endpoints include proposed `GET /api/v1/devices`, `/sync/status`, `/backup_health`, and `/audit_logs`; hospital/user aggregate schemas are missing. Backend must define aggregate APIs or documented queries. Do not invent endpoint paths.

**Expected data:** Counts, aggregation period, scope, as-of timestamp, sync severity and recent event summary, with definitions and timezone supplied by contract.

**Validation:** Date/range filters must match backend-supported limits; tenant/facility context validated server-side.

**Errors:** Partial/unavailable metric, stale timestamp, empty dataset, forbidden, offline/timeout and API failure are distinct. Do not substitute mock values.

**Acceptance:** Every displayed figure has a backend source and scope/time context; missing metrics are omitted or explicitly unavailable; charts have text/table alternatives and responsive accessible labels.

**Current implementation status (2026-12-23):** Route scaffold only. The page renders a `ModuleScaffoldCard` and, solely behind the opt-in synthetic-fixture flag, clearly labelled synthetic metric cards with `MockDataBanner`; with fixtures off it renders an explicit "no live metrics" empty state. No aggregate API is connected and no acceptance criterion is met.
