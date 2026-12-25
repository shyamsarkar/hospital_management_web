# Module: Reports and audit logs

**Purpose:** Provide authorized control-plane activity and aggregate operational reports, including user, hospital, device and synchronization activity where available.

**Audit event ownership:** Rails control-plane audit events cover login/logout, user management, role and permission changes, hospital administration, and device registration/revocation. Desktop-originated events cover patient access, clinical record changes, clinical operations and local user activity. The portal must not conflate these event sources. The desktop repository documents local audit records, but no verified Rails ingestion, storage, projection or portal API for desktop audit events was found. The backend contract must define which desktop events are synchronized, how they are authenticated and tenant-scoped, what metadata is retained/redacted, how they are distinguished from Rails events, and which authorized portal roles can view them. Do not imply desktop audit events are currently synchronized or available in the portal.

**Allowed roles:** Tenant administrators and read-only auditors according to backend grants; platform audit access is separately controlled and audited.

**Screens:** Audit log viewer, activity filters/detail, and report summaries/downloads only where an endpoint and export policy exist.

**API dependency:** Proposed `GET /api/v1/audit_logs`; sync/device/status endpoints may support operational reporting. Dedicated user/hospital/device/sync report endpoints, export capability, retention and detail schemas are unspecified. Do not invent them.

**Expected data:** Event ID/time, actor, action, target metadata, result and request ID as approved. Exclude PHI, secret values and clinical payloads.

**Validation:** Backend-supported date range, actor/action filters, sorting and pagination only. Search must not accept arbitrary payload fields.

**Errors:** Forbidden, invalid filters, expired session, partial availability, throttling and network failure. Avoid logging report contents.

**Acceptance:** Results are read-only unless contract says otherwise, tenant-scoped server-side, paginated and timestamped; event source (Rails or desktop) is clear where both are exposed; audit records are not editable/deletable from portal; sensitive details are redacted per contract.

**Current implementation status (2026-12-23):** Synthetic UI previews implemented for both areas. Reports (`frontend/src/features/reports/`): tabbed fixture-derived summaries for hospitals/users/devices/synchronization with UTC-day date-range validation, search, pagination, an explicit export-unavailable notice, and selectable loading/empty/unavailable states. Audit logs (`frontend/src/features/audit/`): read-only fixture table with search, event-type/hospital/result/source/date-range filters, pagination, detail dialog, and an explicit desktop-events-unavailable state; records cannot be edited or deleted. Both render `MockDataBanner`. No Rails endpoint is connected; report/audit schemas, filters, export policy, retention and desktop-event ingestion remain unresolved, and no server-backed acceptance criterion is met.
