# Module: Roles and permissions

**Purpose:** Inspect and, where supported, manage tenant portal roles and their permission grants.

**Allowed roles:** Authorized tenant role administrators; platform-level role changes only if explicitly defined for platform administrators.

**Screens:** Role list/detail, permission catalogue, role-permission management, user-role assignment (membership association).

**API dependency:** Reference lists `GET /api/v1/permissions`, `GET/POST/PATCH /api/v1/roles`, and membership CRUD. It does not document permission mutation or exact role assignment operations. Do not assume role CRUD means permission grants can be edited.

**Expected data:** Role ID/name/description/scope, permission codes and descriptions, effective membership grants, and protected/system role flags if backend defines them.

**Validation:** Unique names, allowed permissions, scope compatibility and protected-role constraints must come from server contract.

**Errors:** Forbidden, protected role, invalid/unknown permission, conflicting update, cross-tenant resource and network failure.

**Acceptance:** Permission labels and grants come from backend; changes require confirmation and are server-authorized; permission changes refresh effective access; unavailable mutations are not presented as functional.

**Current implementation status (2026-12-23):** In-memory illustrative UI preview implemented in `frontend/src/features/roles/` (role listing, search, system/custom filter, grouped illustrative permission catalogue, read-only system role details, custom role create/edit form). Final permission codes, inheritance rules, protected-role policy, and backend mutations remain unresolved.
