# problem.md — Web Admin Portal Work Plan

## Scope

This repository plans the React administration portal for a Rails control plane. It does not contain the Rails application. `../hospital_management` is the Tauri desktop repo; its API design document is a proposal/reference and no backend OpenAPI document was found during the documentation review. Desktop owns clinical and offline workflows. Portal feature work that depends on APIs is blocked until matching endpoints and schemas are available in reviewed OpenAPI.

Follow the phase order in [development-roadmap.md](docs/development-roadmap.md). Complete one task at a time and update [progress.md](progress.md). Do not treat documentation of a route as evidence that it is implemented.

## Phase 1 — Documentation and architecture approval

- [ ] D1 Review portal/desktop/backend boundaries and approve product scope.
- [ ] D2 Review authentication, RBAC, tenancy, API and security decisions.
- [ ] D3 Confirm Princess Computer identity source, assets and web token adaptation.
- [ ] D4 Resolve backend/OpenAPI ownership, readiness and first API phase dependencies.

## Phase 2 — React foundation and shell

- [ ] W1.1 Set up Vite + React + strict TypeScript + MUI, scripts, formatting/lint, Vitest and CI.
- [ ] W1.2 Build app shell, theme, layout, route structure, error boundary and notifications.
- [ ] W1.3 Implement typed API client, cookie credentials, error mapping and validated tenant hint; generate OpenAPI types when available.

## Phase 3 — Authentication and protected routes

- [ ] W2.1 Implement login/logout/current-user and session-expiry handling from approved API contract.
- [ ] W2.2 Implement MFA/password flows only where backend contract supports them.
- [ ] W2.3 Add tenant context selection, permission context and route/action guards.

## Phase 4 — Dashboard and hospital management

- [ ] W3.1 Implement backend-backed dashboard metrics, activity and sync overview (blocked on defined aggregate APIs).
- [ ] W3.2 Implement tenant/hospital and facility list, detail, create/edit/status, search and pagination.

## Phase 5 — User management and roles/permissions

- [ ] W4.1 Implement user/membership listing, creation/invitation if supported, editing and activation.
- [ ] W4.2 Implement membership scope and role assignment.
- [ ] W4.3 Implement role and permission catalogue/management operations supported by API.

## Phase 6 — Devices and synchronization monitoring

- [ ] W5.1 Implement registered device list/detail and assignment/status/last-seen fields.
- [ ] W5.2 Implement device revocation with backend-required confirmation/MFA.
- [ ] W5.3 Implement license/offline-grace status.
- [ ] W5.4 Implement sync lag, pending/failed/conflict summaries and snapshot history where APIs expose them.

## Phase 7 — Reports, audit logs and settings

- [ ] W6.1 Implement audit log viewer with documented filters and pagination.
- [ ] W6.2 Implement user/hospital/device/sync reports only where APIs provide them.
- [ ] W6.3 Implement profile, application preferences/theme and authorized organization settings.
- [ ] W6.4 Implement platform tenant/plan/subscription/invoice views only where authorized API phases exist.

## Phase 8 — Quality and production readiness

- [ ] Q1 Complete unit, component and Playwright key-flow coverage.
- [ ] Q2 Complete accessibility, responsive, browser and performance review.
- [ ] Q3 Complete deployment configuration, security review, production build and smoke checks.

## API blockers

Reference paths and current status are tracked in [frontend-api-integration.md](docs/frontend-api-integration.md). Dashboard aggregate/report endpoints, profile mutation, user-account operations, permission mutation, audit details/filters, restore/conflict history and settings schemas are not specified by the reference and must not be invented.
