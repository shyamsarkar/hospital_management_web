# progress.md — HMS Rails API backend

_Last updated: 2026-12-25 (foundation milestone)_

## Confirmed product direction

- [x] Rails API + PostgreSQL is the centralized control plane for shared administrative data, system records, authentication, authorization, business rules, APIs and future synchronization coordination.
- [x] The React portal handles hospital administration, users, roles, reports and device operations; the Tauri applications retain offline-first clinical workflows and encrypted local SQLite.
- [x] The backend scope includes strict hospital isolation, browser sessions/password management and eventual MFA, membership/facility-scoped authorization, hospital/department/facility management (no branches), users, devices, audit records, dashboards/reports and secure desktop synchronization.
- [x] Hospital is the tenant/isolation boundary; users may have multiple hospital memberships, super-admin is a global role, and RLS uses server-derived hospital context.
- [ ] The detailed facility model, browser-session contract, device/sync protocol, audit redaction/retention and deployment topology remain decisions requiring approval before implementation.

## Implemented and locally verified

- [x] Rails 8.1.4 API-only application consolidated at `backend/` inside the `hospital_management_web` monorepo (moved from the former sibling `hospital_management_api` repository; its empty Git metadata was dropped because it had no commits). Nothing lives inside `frontend/` except the React portal.
- [x] Minimal framework set: Action Mailer, Action Cable, Active Storage, Action Mailbox, Action Text railties removed; Solid Cache/Queue/Cable and their schemas, Docker/CI/Kamal/Thruster artifacts removed for a lean API surface.
- [x] `/api/v1` namespace with a single source of truth for version metadata (`Api::Meta`) and an `X-Api-Version` response header on every v1 controller.
- [x] `GET /api/v1/health` returning status, application name, API version, and PostgreSQL connectivity (`Health::DbCheck` executes `SELECT 1`); HTTP 503 when the database cannot be reached.
- [x] Centralized JSON error envelopes for unmatched API routes, record-not-found, missing parameters, and unexpected exceptions, with server-side-only logging of exception details.
- [x] Environment-variable PostgreSQL configuration for development/test/production; `.env.example` placeholders; `.env*` gitignored.
- [x] CORS allowlist middleware installed only when `HMS_API_ALLOWED_ORIGINS` lists approved origins.
- [x] RSpec suite: 25 examples across request, presenter, service, routing and context specs — 18 pass locally; 7 table-backed examples are pending until PostgreSQL is available (`bundle exec rspec`).
- [x] RuboCop with rubocop-rails: `bundle exec rubocop` reports no offenses (double-quote string convention adopted in `.rubocop.yml`).
- [x] Empty-by-design `db/seeds.rb`; no hospital, user, or clinical data exists anywhere.
- [~] Initial UUID migration authored for hospitals, global users, hospital roles and memberships, including forced PostgreSQL RLS and transaction-local context functions. It has not run or been database-verified because PostgreSQL is unavailable locally.

## Verification caveats (stated plainly)

- No PostgreSQL server was reachable on this machine during the milestone (nothing listens on 5432), so real database connectivity was NOT verified. The suite proves the connected response shape via stubs and the disconnected HTTP 503 path through the genuine failed connection.
- The repository is initialized with Git (`main` branch) but nothing has been committed or pushed yet.

## Not implemented (planned milestones)

- [ ] Authentication (cookie sessions, CSRF contract), RBAC, and permission enforcement.
- [~] Hospital, user, membership and role schema/RLS migration authored; it needs PostgreSQL execution and database-backed verification.
- [~] Cross-hospital RLS database specs and backend CI with a non-superuser PostgreSQL application role authored; awaiting the first GitHub Actions run.
- [ ] Hospital/user/device CRUD resources with presenters and request specs.
- [ ] Audit logging, rate limiting, desktop sync transport, OpenAPI contract generation.

## Decisions required before the first schema/API slice

- [x] Hospital is the tenant/isolation boundary; branches are not a feature; users can have multi-hospital memberships and platform super-admin is a separate global role.
- [ ] Approve the facility/department scope and final role/permission model documented in `docs/architecture.md`.
- [ ] Approve authentication/CSRF/CORS specifics: session semantics, CSRF header name, approved portal origins for `HMS_API_ALLOWED_ORIGINS`.
- [x] Approve Row-Level Security keyed on server-derived hospital context and the first schema/migration batch.
- [ ] Approve audit retention/redaction rules for desktop-originated events and the rate-limiting approach.
- [ ] Approve deployment topology and database provisioning (managed Postgres version, backup policy).

## Next task

Verify the first GitHub Actions backend-CI run, which provisions PostgreSQL, executes the migration and runs the database-backed RLS specs. Authentication starts only after the cookie-session and OpenAPI contract are approved.
