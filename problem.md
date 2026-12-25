# problem.md — Web Admin Portal Work Plan

## Scope

This monorepo contains the React administration portal and a foundation-level Rails control plane under `backend/`. `../hospital_management` is the Tauri desktop repo; its API design document is a proposal/reference, not an approved backend contract. Rails/PostgreSQL is the central authority for shared administration data, identity, authorization and future synchronization coordination; desktop owns clinical and offline workflows. Portal feature work that depends on APIs is blocked until matching endpoints and schemas are available in reviewed OpenAPI.

Follow the integrated phase order in [development-roadmap.md](docs/development-roadmap.md). Complete one task at a time and update [progress.md](progress.md). Do not treat documentation of a route as evidence that it is implemented.

## Backend delivery track

- [x] B0.1 Confirm Rails API + PostgreSQL as the control plane for multi-tenancy, authentication, authorization, administration, devices, audit, reporting and future desktop synchronization; keep clinical workflows in Tauri.
- [~] B0.2 Confirmed: hospital is the tenant/isolation boundary, branches are out of scope, users may have memberships in multiple hospitals, super-admin is global, and RLS uses server-derived hospital context. Pending: facility scope, session/CSRF/CORS rules, database provisioning and OpenAPI ownership.
- [~] B1.1 Backend CI with an ephemeral PostgreSQL 16 service is authored; verify its first GitHub Actions run. Local PostgreSQL provisioning and real database-backed verification remain pending.
- [ ] B2.1 Publish the initial reviewed OpenAPI slice for auth, current user, hospital context, errors and pagination; provide a reachable test environment.
- [~] B2.2 Initial hospital-isolation migrations, RLS foundation and cross-hospital database specs authored; execute against PostgreSQL before cookie authentication.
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
