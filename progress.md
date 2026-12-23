# progress.md

_Last updated: 2026-12-23_

## Confirmed technical baseline

- [x] This repository documents a React administration portal; it contains no initialized web application yet.
- [x] The portal's fixed stack is React 19, strict TypeScript, Vite, Material UI, React Router, TanStack Query, Axios, React Hook Form, Zod, Recharts and Vitest; React Testing Library and Playwright cover component and browser-flow tests.
- [x] Clinical workflows and offline-first local data belong to the separate Tauri + Rust + SQLCipher desktop application in `../hospital_management`.
- [x] The portal is intended to communicate with a Rails REST control plane; no Rails implementation or OpenAPI specification has been verified.
- [x] Browser auth is specified as server-managed cookie session; UI permission checks are not authorization.
- [x] Tenant context is not authority; backend validation and authorization are required.
- [x] No PHI in browser storage, URLs, logs or telemetry; SaaS money uses integer paise.

These are the current technical documentation baseline, not a statement that the owner has approved every product or backend design choice.

## Proposed architectural decisions

- [ ] Rails/PostgreSQL as central authority for shared identity, tenant and control-plane data.
- [ ] Separate tenant-admin and platform-super-admin route areas.
- [ ] Princess Computer visual identity mapped into the portal's MUI theme system.
- [ ] Desktop clinical workflows remain out of the web portal.

## Pending owner approval

- [ ] Product scope, tenant-versus-hospital terminology, actor roles and platform-admin boundaries.
- [ ] Princess Computer source revision, asset reuse, design token mapping, fonts and responsive shell.
- [ ] Deployment provider, environment topology, supported browsers and timezone display policy.
- [ ] Approval of the proposed architecture and API contract ownership/process.

## Backend-dependent decisions and blockers

- [ ] No Rails backend implementation or OpenAPI specification has been verified; no portal endpoint is verified as live.
- [ ] Backend owner/location, delivery schedule, versioned OpenAPI source and test environment.
- [ ] Auth/session cookie, CSRF, CORS, MFA, expiry and revocation behavior.
- [ ] Permission codes/grants, membership/facility scope, tenant semantics and platform authorization.
- [ ] Dashboard/report aggregates; user/profile lifecycle; role assignment and permission mutation; audit filtering/details; settings schemas.
- [ ] Device, license, sync, snapshot and restore/conflict read contracts.
- [ ] Desktop audit-event synchronization, Rails ingestion/storage, event-source metadata, redaction, retention and authorized portal visibility.

See [API integration](docs/frontend-api-integration.md), [security](docs/security.md), and [module requirements](docs/modules/).

## Completed documentation

- [x] Added overview, system architecture, requirements, frontend architecture and design system.
- [x] Added API integration dependency inventory and explicit approval gate.
- [x] Added authentication, authorization, tenancy and security documentation.
- [x] Added module specs for authentication, dashboard, hospitals, users, roles/permissions, devices, synchronization, reports/audit logs and settings.
- [x] Added phased development roadmap, testing strategy and deployment plan.
- [x] Updated repository guidance and work checklist with React 19 stack and independent/backend-dependent work boundaries.
- [x] No React or Rails application code is implemented as part of these docs; no application tests have been run.

## Next implementation phase

Phase 2 — React foundation and shell may begin after Phase 1 product-scope and design-token approvals. Its initialization, TypeScript/Vite setup, MUI theme, routing, app shell and reusable UI components do not require Rails endpoints. Do not begin backend-dependent integrations until the API contract approval gate passes. Track individual tasks in [problem.md](problem.md) and the [development roadmap](docs/development-roadmap.md).
