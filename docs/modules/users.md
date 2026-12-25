# Module: Users and memberships

**Purpose:** Manage portal user accounts and their hospital/tenant membership and role assignments.

**Allowed roles:** Tenant user administrators within authorized tenant/facility scope; platform administrators only for platform-level functions exposed by backend.

**Screens:** User/membership list, create/invite if supported, edit, activate/deactivate, membership detail, role assignment, search and pagination.

**API dependency:** Reference proposes CRUD `/api/v1/memberships` and `/auth/me`; it does not specify user account endpoints, invitation semantics, activation routes or complete schemas. These are explicit backend dependencies; do not invent paths.

**Expected data:** User identity fields approved for display, status, memberships, facility scope, role identifiers/names and timestamps. No clinical data.

**Validation:** Email/identity formats, required fields, membership uniqueness and role/facility compatibility from backend contract; server errors map to fields.

**Errors:** Duplicate identity/membership, invalid assignment, forbidden, cross-tenant, stale update, session expiry, rate limit and network failure.

**Acceptance:** List/search/page uses documented server behavior; mutations are limited by effective permission; deactivation and role changes are confirmed and server-verified; cached user/permission data is invalidated after changes.

**Current implementation status (2026-12-23):** In-memory synthetic UI preview implemented in `frontend/src/features/users/` (listing, search, status/hospital filters, pagination, detail dialog, add/edit forms with Zod validation, status confirmation dialog). Invitations, multi-membership rules, account lifecycle APIs, and permission-cache invalidation remain pending.
