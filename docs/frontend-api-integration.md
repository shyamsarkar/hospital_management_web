# Frontend API integration

## Contract status and approval gate

The reference is `../hospital_management/docs/api-design.md`. It describes a phased, proposed API contract in the desktop repository. The in-monorepo Rails backend has a foundation API but no reviewed OpenAPI specification or portal feature endpoints. **There are no verified live API endpoints for this portal.** Every path below is proposed only and must not be treated as implemented or available. Frontend implementation must not assume endpoint availability or infer response schemas.

Before any backend-dependent integration, the product owner and backend owner must approve a versioned OpenAPI contract and provide a reachable test environment. Approval must cover endpoint availability, request/response schemas and examples, cookie/CSRF/CORS behavior, tenant and facility scope, permission rules, validation/errors, pagination/filtering/sorting, and compatibility/deprecation policy. Record the approved contract revision in frontend project documentation. Until then, only independent frontend foundation work may proceed.

## Frontend work boundary

**Independent work:** React 19 initialization, TypeScript configuration, Vite setup, MUI theme and design-token mapping, routing, application shell, reusable UI components, accessibility patterns and local component/unit testing.

**Backend-dependent work:** Login integration, user management, hospital/facility management, roles and permissions, dashboard data, devices, synchronization monitoring, reports and audit logs. These features require approved contracts; documented proposals do not establish availability.

## Current reference conventions (provisional)

| Concern | Reference proposal / required confirmation |
|---|---|
| Base URL | `/api/v1`; production origin and environment configuration are TBD |
| Format and IDs | JSON; UUID identifiers |
| Browser authentication | Devise cookie session; secure cookie flags, CSRF, credentialed CORS and exact renewal behavior require backend confirmation |
| Tenant context | `X-Tenant-Id` hint validated against membership; server derives authorization |
| Device authentication | Separate signed Ed25519 device headers; browser must never impersonate a device |
| Errors | `{ "error": { "code", "message", "details", "request_id" } }` proposed |
| Statuses | 200/201/204; 401 unauthenticated; 403 forbidden/revoked; 404 including cross-tenant; 409 stale epoch; 422 validation/hash mismatch; 429 throttled |
| Pagination | `page` and `per_page` (proposed max 100); replay uses cursor pagination |
| Idempotency | `Idempotency-Key` for listed sync and snapshot initiation requests; browser mutations to confirm per endpoint |
| Versioning | URL prefix `/api/v1`; compatibility/deprecation policy TBD |

## Client behavior

Use HTTPS and a single configured API client. Send cookie credentials only to the approved API origin and include the backend-required CSRF token/header on unsafe requests. Do not persist auth tokens in JS storage. Handle 401 by clearing in-memory user/query state and returning to login; session-expired UX should explain unsaved form loss. Handle 403 as access denied, 404 as unavailable/not found, 422 as field/form validation, 429 with server retry guidance, and network/5xx failures with a retryable connectivity message. Avoid retrying non-idempotent mutations without an idempotency contract. Do not log request bodies or sensitive response data.

Filtering and sorting parameter names, response envelopes, total counts, cursors, date formats, paise fields, rate limits, retry policy and token/session refresh semantics remain to be specified by backend. Cookie session revalidation through `/auth/me` is expected; no client token refresh endpoint is assumed.

## Endpoint dependency inventory

Paths are relative to `/api/v1` unless shown otherwise. They follow the reference document's notation and must be made concrete in OpenAPI.

| Portal capability | Reference endpoints | Status |
|---|---|---|
| Auth/current user | `POST /auth/login`, `DELETE /auth/logout`, `GET /auth/me`; MFA/password and tenant switch paths | Proposed, unverified |
| Tenant/settings/facilities | `GET/PATCH /tenant`, `/tenant/settings`; CRUD `/facilities`, `/facilities/:id/departments` | Proposed, unverified |
| Memberships/RBAC/audit | CRUD `/memberships`; `GET/POST/PATCH /roles`; `GET /permissions`; `GET /audit_logs` | Proposed, unverified; detail/filter schema absent |
| Platform | CRUD `/platform/tenants`, `/platform/plans`, `/platform/subscriptions`; `GET /platform/invoices` (Phase 6) | Proposed, unverified |
| Devices/licensing | `POST /activation_codes`; `GET /devices`; `POST /devices/:id/revoke`; `GET /license` | Proposed, unverified |
| Sync/backup | `GET /sync/status`; `GET /backups/snapshots`; `GET /backup_health` | Proposed, unverified |
| Dashboard/report aggregates | No dedicated dashboard/report endpoints specified | Backend dependency; no endpoints invented |

The reference does not specify whether `GET /audit_logs` combines desktop-originated events with Rails control-plane events. Desktop audit synchronization, ingestion/storage, event-source metadata, redaction, retention and portal visibility are unresolved contract requirements; see [reports and audit logs](modules/reports.md).

## Backend readiness gate

Before a feature phase: backend provides a versioned OpenAPI spec, request/response schemas, examples, permission matrix, tenant behavior, validation/error cases, pagination/filter/sort definitions, and a reachable test environment. Generate types from the spec and record the spec revision used by the frontend.
