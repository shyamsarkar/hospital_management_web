# problem.md — Web Admin Portal Work Plan

## Scope

This monorepo contains the React administration portal and a foundation-level Rails control plane under `backend/`. `../hospital_management` is the Tauri desktop repo; its API design document is a proposal/reference, not an approved backend contract. Rails/PostgreSQL is the central authority for shared administration data, identity, authorization and future synchronization coordination; desktop owns clinical and offline workflows. Portal feature work that depends on APIs is blocked until matching endpoints and schemas are available in reviewed OpenAPI.

Follow the integrated phase order in [development-roadmap.md](docs/development-roadmap.md). Complete one task at a time and update [progress.md](progress.md). Do not treat documentation of a route as evidence that it is implemented.

## Backend delivery track

- [~] D4.0 Synchronization architecture and versioned draft OpenAPI contract created; no synchronization endpoints or desktop code implemented.
- [~] D4.0.2 Reconciliation prepared with explicit unresolved desktop-assessment dependencies; no synchronization implementation.
- [~] D4.0.3 Desktop schema assessment reconciled; initial scope and contract draft updated; D4.1 implementation remains deferred.
- [~] D4.0.4 Final synchronization decisions proposed and D4.0 contract reconciled; owner approval remains required before D4.1.
- [ ] D4.0.5 Owner approval register prepared; all owner decisions pending and D4.1 blocked.
- [~] D4.0.6 Owner-approved initial D4.1 scope recorded. Audit and deferred clinical domains remain excluded; technical implementation gates remain blocked.
- [~] D4.0.7 D4.1 entity/device/readiness designs documented; exact projections, permissions, idempotency and cursor gates remain unresolved.
- [~] D4.0.8 Final owner decision pack prepared at [D4.1 Owner Decisions](docs/synchronization-d4.1-owner-decisions.md). It records safe technical recommendations and owner decisions still required; no D4.1 runtime implementation is authorized.
- [~] D4.0.10 Desktop evidence and central contract reconciliation prepared at [D4.0.10 Reconciliation](docs/synchronization-d4.0.10-reconciliation.md). The D4.0.9 report was unavailable and must be transferred or supplied; no finding was invented. D4.1 remains blocked by exact projections, permissions, device lifecycle, MRN, conflicts and retention/resnapshot decisions.
- [~] D4.0.11 Final desktop-to-Rails contract reconciliation prepared at [D4.0.11 Final Reconciliation](docs/synchronization-d4.0.11-final-reconciliation.md). The D4.0.9 report was transferred and hash-verified. It confirms local counters, local integer versions, outbox behavior and missing central pull/replay/device/MRN/slot authority. D4.1 remains blocked and not ready for implementation.
- [~] D4.0.12 Final owner approval proposal prepared at [D4.1 Final Owner Approval Proposal](docs/synchronization-d4.1-final-owner-approval.md). It provides safe technical defaults for all remaining D4.1 decisions without approving them. D4.1 remains blocked.
- [~] D4.0.13 Final owner proposal amended with receipt/cursor recovery, offline appointment confirmation and transactional overlap rules, desktop source-ID attribution, runtime permission-catalog reinspection, aggregate-scoped versions and staged approval gates. The proposal and gates remain unapproved; D4.1 remains blocked. Documentation only.
- [~] D4.0.14 Owner explicitly approved the amended D4.1 proposal on 2026-12-25 (approved revision SHA-256 `4e2840a6cc703e8168ef79f146bbf7866836cc28f7eb0ba8ab18d649065e2b12`). Bounded implementation is authorized subject to mandatory engineering reviews; production deployment and deferred domains remain out of scope. Approval recorded only; no implementation.
- [~] D4.1.1-R2 Owner approved the current amended proposal and Decisions A–D on 2026-12-25. Historical fingerprint remains preserved. At R2, API/OpenAPI review and CI were blocked; the R3 record below supersedes that gate status. Security/schema, reliability and isolated migration rollback reviews passed.
- [~] D4.1.1-R3 corrected the registration body/query contract, OpenAPI validation and Ruby setup configuration. Full RSpec: 58 examples/0 failures; RuboCop: 62 files/no offenses. Redocly passes both documents with a narrow documented waiver for the no-input CSRF route. The corrected GitHub Actions workflow has not run, so CI remains outstanding and D4.1.2 remains blocked/not authorized. Details: [readiness](docs/synchronization-d4.1-readiness.md), [approval register](docs/synchronization-approval-register.md).

- [~] B2 Authentication/RBAC foundation implemented in the Rails control plane; focused security tests and final role approvals remain in progress.

- [x] B0.1 Confirm Rails API + PostgreSQL as the control plane for multi-tenancy, authentication, authorization, administration, devices, audit, reporting and future desktop synchronization; keep clinical workflows in Tauri.
- [~] B0.2 Confirmed: hospital is the tenant/isolation boundary, branches are out of scope, users may have memberships in multiple hospitals, super-admin is global, and RLS uses server-derived hospital context. Pending: facility scope, session/CSRF/CORS rules and OpenAPI ownership.
- [~] B1.1 Backend CI with an ephemeral PostgreSQL 16 service is authored; its first run failed during Ruby setup. The workflow now relies on setup-ruby discovering `backend/.ruby-version` from its configured backend working directory, but an actual successful workflow run remains outstanding.
- [x] B1.2 Add dedicated non-superuser runtime/migration roles and isolated HMS databases to the existing Docker cluster, migrate development/test, verify forced RLS, and prepare configurable development LAN binding. PostgreSQL is loopback-only; the existing `shyam` database remains untouched.
- [ ] B2.1 Publish the initial reviewed OpenAPI slice for auth, current user, hospital context, errors and pagination; provide a reachable test environment.
- [x] B2.2 Initial hospital-isolation migrations and cross-hospital database specs executed against PostgreSQL 16 as the non-superuser application role; cross-hospital reads/writes and privileged-field protections pass. Authentication and endpoint-level authorization remain unimplemented.
- [ ] B3.1 Deliver hospital/facility, membership/user and role/permission APIs one approved vertical slice at a time, then integrate their portal screens.
- [ ] B4.1 Define the desktop device-authentication/synchronization contract before implementing device, licensing or sync transport APIs.

## Phase 1 — Documentation and architecture approval

- [ ] D1 Review portal/desktop/backend boundaries and approve product scope.
- [ ] D2 Review authentication, RBAC, tenancy, API and security decisions.
- [ ] D3 Confirm Princess Computer identity source, assets and web token adaptation.
- [ ] D4 Resolve backend/OpenAPI ownership, readiness and first API phase dependencies.

## Phase 2 — React foundation and shell

- [x] W1.1 Set up Vite + React + strict TypeScript + MUI, scripts, formatting/lint, Vitest and CI. *(Vite 8, React 19, strict TypeScript 5.9, MUI 7, ESLint, Prettier, Vitest, typecheck/lint/test/build configured and passing inside `frontend/`. CI workflow implemented at `.github/workflows/frontend-ci.yml`: push to `main` and pull requests targeting `main`, Ubuntu runner, Node 22 LTS with npm lockfile caching, `npm ci`, then both `tsc --noEmit` project checks, lint, format check, tests, and production build — all from `frontend/` with `contents: read` permissions and no suppressed failures. The workflow is implemented and locally validated; it has not yet executed successfully on GitHub Actions.)*
- [~] W1.2 Build app shell, theme, layout, route structure, error boundary and notifications. *(App shell with configurable `left`/`right` sidebar placement, light/dark/system theme with provisional Princess Computer candidate tokens, dedicated routes for `/login`, `/dashboard`, `/hospitals`, `/users`, `/roles-permissions`, `/devices`, `/synchronization`, `/reports`, `/audit-logs`, and `/settings`, `NotificationProvider` snackbar, `ErrorBoundary`, and reusable `DataTable`/`SearchFilterBar`/`PaginationBar`/`ConfirmDialog`/`FormFields`/`StatusBadge`/state components implemented. Final brand token, asset, font, and sidebar-position approvals pending.)*
- [~] W1.3 Implement typed API client, cookie credentials, error mapping and validated tenant hint; generate OpenAPI types when available. *(Axios client with `withCredentials: true`, in-memory `X-Tenant-Id` hint, CSRF provider hook, normalized error mapper and TanStack Query client implemented. OpenAPI type generation blocked until reviewed OpenAPI spec exists.)*

## Phase 3 — Authentication and protected routes

- [ ] W2.1 Implement login/logout/current-user and session-expiry handling from approved API contract.
- [ ] W2.2 Implement MFA/password flows only where backend contract supports them.
- [ ] W2.3 Add tenant context selection, permission context and route/action guards.

## Phase 4 — Dashboard and hospital management

- [~] W3.1 Implement backend-backed dashboard metrics, activity and sync overview (blocked on defined aggregate APIs). *(Route scaffold implemented; fixture-flag-gated synthetic metric cards and an explicit no-live-metrics empty state exist. No aggregate API is connected.)*
- [~] W3.2 Implement tenant/hospital and facility list, detail, create/edit/status, search and pagination. *(Synthetic in-memory UI preview implemented for list, search, status filter, pagination, detail dialog, add/edit forms, and status confirmation. Facility/department sub-resources and real backend persistence remain blocked on approved OpenAPI contracts.)*

## Phase 5 — User management and roles/permissions

- [~] W4.1 Implement user/membership listing, creation/invitation if supported, editing and activation. *(Synthetic in-memory UI preview implemented for listing, search, status/hospital filters, pagination, detail dialog, add/edit forms, and activation confirmation. Invitations, account lifecycle, and real backend persistence remain blocked on approved OpenAPI contracts.)*
- [ ] W4.2 Implement membership scope and role assignment. *(Illustrative single-role selector exists in UI preview only; multi-membership and facility-scope rules await backend contract.)*
- [~] W4.3 Implement role and permission catalogue/management operations supported by API. *(Illustrative UI preview implemented for role list, search, type filter, grouped permission catalogue, read-only system roles, and custom role create/edit forms. Final permission codes, inheritance rules, and API mutations remain blocked.)*

## Phase 6 — Devices and synchronization monitoring

- [~] W5.1 Implement registered device list/detail and assignment/status/last-seen fields. *(Synthetic in-memory UI preview implemented with search, status/hospital filters, pagination, detail view, epoch, sync state, and license status. Backend integration blocked.)*
- [~] W5.2 Implement device revocation with backend-required confirmation/MFA. *(Local-preview confirmation dialog implemented only; real server-confirmed revocation and MFA/reauthentication policy blocked on backend contract.)*
- [ ] W5.3 Implement license/offline-grace status.
- [~] W5.4 Implement sync lag, pending/failed/conflict summaries and snapshot history where APIs expose them. *(Synthetic read-only monitoring preview implemented: summary cards, device sync table, recent activity, filterable/paginated history, detail dialogs with explicit no-retry notices. Snapshot/restore/conflict contracts remain blocked; nothing is live.)*

## Phase 7 — Reports, audit logs and settings

- [~] W6.1 Implement audit log viewer with documented filters and pagination. *(Synthetic read-only preview implemented with search, event-type/hospital/result/source/date filters, pagination, detail dialog, and an explicit desktop-events-unavailable state. Rails audit schema/filters remain blocked.)*
- [~] W6.2 Implement user/hospital/device/sync reports only where APIs provide them. *(Synthetic fixture-derived summaries implemented with date-range validation, search, pagination and an explicit export-unavailable notice. No report endpoint exists; nothing is presented as live.)*
- [~] W6.3 Implement profile, application preferences/theme and authorized organization settings. *(Local light/dark/system theme preference implemented and tested; profile and organization settings remain blocked on schemas.)*
- [ ] W6.4 Implement platform tenant/plan/subscription/invoice views only where authorized API phases exist.

## Phase 8 — Quality and production readiness

- [ ] Q1 Complete unit, component and Playwright key-flow coverage.
- [ ] Q2 Complete accessibility, responsive, browser and performance review.
- [ ] Q3 Complete deployment configuration, security review, production build and smoke checks.

## API blockers

Reference paths and current status are tracked in [frontend-api-integration.md](docs/frontend-api-integration.md). Dashboard aggregate/report endpoints, profile mutation, user-account operations, permission mutation, audit details/filters, restore/conflict history and settings schemas are not specified by the reference and must not be invented.
