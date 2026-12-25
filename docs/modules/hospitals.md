# Module: Hospitals and organization

**Purpose:** Administer tenant/hospital identity, facilities and departments as allowed by backend policy.

**Allowed roles:** Tenant administrators for own organization; platform super administrators for platform tenant administration. Exact capabilities are backend-defined.

**Screens:** Hospital/tenant list, create/edit, details, activation/deactivation, search and pagination; facility and department screens if included in approved scope.

**API dependency:** Proposed `GET/PATCH /api/v1/tenant`, `/tenant/settings`, CRUD `/facilities`, CRUD `/facilities/:id/departments`, and CRUD `/platform/tenants`. Endpoint availability and exact methods/schema require OpenAPI confirmation.

**Expected data:** Stable ID, display name, status, facilities/departments, timestamps and permitted contact/configuration fields. Do not assume tenant equals one hospital.

**Validation:** Required fields, lengths, formats, uniqueness and activation constraints must mirror server schema. Server remains authoritative.

**Errors:** Field validation (422), duplicate/conflict, forbidden, unavailable/cross-tenant (404/403), stale update conflict, throttling and connectivity failure.

**Acceptance:** Authorized users can list/search/page and perform only contracted mutations; status changes require clear confirmation; records are scoped by server membership; all forms support keyboard and narrow viewports.

**Current implementation status (2026-12-23):** In-memory synthetic UI preview implemented in `frontend/src/features/hospitals/` (listing, search, status filter, pagination, detail dialog, add/edit forms with Zod validation, status confirmation dialog). Facility/department sub-resources, backend persistence, server validation/conflict handling, and tenant-versus-hospital approval remain pending.
