# progress.md — MH Rails API backend

_Last updated: 2026-12-25 (D4.1.1-R3 API/OpenAPI/CI reconciliation)_

## Confirmed product direction

- [x] Rails API + PostgreSQL is the centralized control plane for shared administrative data, system records, authentication, authorization, business rules, APIs and future synchronization coordination.
- [x] The React portal handles hospital administration, users, roles, reports and device operations; the Tauri applications retain offline-first clinical workflows and encrypted local SQLite.
- [x] The backend scope includes strict hospital isolation, browser sessions/password management and eventual MFA, membership/facility-scoped authorization, hospital/department/facility management (no branches), users, devices, audit records, dashboards/reports and secure desktop synchronization.
- [x] Hospital is the tenant/isolation boundary; users may have multiple hospital memberships, super-admin is a global role, and RLS uses server-derived hospital context.
- [x] The D4.1.1 facility/device identity and lifecycle foundation is owner-authorized and implemented. Facility provisioning remains a server-side responsibility; synchronization transport, broader facility administration, audit/access synchronization and deployment topology remain separate work.

## Implemented and locally verified

- [x] Rails 8.1.4.1 API-only application consolidated at `backend/` inside the `manage_hospital_web` monorepo. The requested sibling path `/home/shyam/Projects/hospital_management_api` is absent. Nothing lives inside `frontend/` except the React portal.
- [x] Minimal framework set: Action Mailer, Action Cable, Active Storage, Action Mailbox, Action Text railties removed; Solid Cache/Queue/Cable and their schemas, Docker/CI/Kamal/Thruster artifacts removed for a lean API surface.
- [x] `/api/v1` namespace with a single source of truth for version metadata (`Api::Meta`) and an `X-Api-Version` response header on every v1 controller.
- [x] `GET /api/v1/health` returning status, application name, API version, and PostgreSQL connectivity (`Health::DbCheck` executes `SELECT 1`); HTTP 503 when the database cannot be reached.
- [x] Centralized JSON error envelopes for unmatched API routes, record-not-found, missing parameters, and unexpected exceptions, with server-side-only logging of exception details.
- [x] Environment-variable PostgreSQL configuration for development/test/production; `.env.example` placeholders; `.env*` gitignored. Local ignored `.env` is mode `0600`.
- [x] CORS allowlist middleware installed only when `MH_API_ALLOWED_ORIGINS` lists approved origins.
- [x] Existing Docker container `psql` (`postgres:16.11`) is running with its original `pgdata` volume and loopback-only host binding `127.0.0.1:5432`. The pre-existing `shyam` database is untouched. The Docker login `shyam` is a superuser and is not used by Rails.
- [x] Pre-deployment fresh-start naming adopted: module `ManageHospitalApi`, databases `manage_hospital_api_{development,test,production}`, roles `mh_migrator`/`mh_api`, `mh_*` RLS functions, `MH_API_*` env vars, `mh_session`/`mh_csrf`/`_mh_internal` cookies, `manage-hospital-web` package. Old `hms_`-initialized databases are intentionally unsupported; fresh database initialization is required and no historical production data migration is provided.
- [x] Development and test databases are migrated through `20261225004000`; forced RLS covers hospitals, users, roles, memberships, facilities and devices. Runtime device/facility grants exclude DELETE. `structure.sql` includes runtime grants via the schema-dump task hook.
- [x] Database-backed RSpec against Docker verifies identity/RBAC, forced RLS, cross-hospital isolation, facility/device constraints, registration/lifecycle permissions, audit atomicity and concurrent operations. Latest D4.1.1-R3 verification: 58 examples, 0 failures; RuboCop: 62 files, no offenses.
- [x] Local host verified: Ubuntu 24.04.5, interface `enp3s0`, DHCP address `10.42.0.44/24`. Rails development binds to `0.0.0.0:3000`; a request from this host to its LAN address returned HTTP 200 / database connected. A request from the separate laptop remains untested. UFW is inactive; port 5432 is loopback-only.
- [x] The accidentally installed host PostgreSQL 16.16 server package and its local cluster were removed after Docker was configured. The PostgreSQL client remains installed; Docker's `pgdata` volume was preserved.
- [x] RuboCop with rubocop-rails: `bundle exec rubocop` reports no offenses (double-quote string convention adopted in `.rubocop.yml`).
- [x] Empty-by-design `db/seeds.rb`; no hospital, user, or clinical data exists anywhere.
- [x] UUID identity schema, forced PostgreSQL RLS and transaction-local context are migrated and database-verified in both Docker-backed environments. Subsequent migrations restrict membership assignment writes and grant only required runtime metadata access.

## Verification caveats (stated plainly)

- These checks verify local authentication/RBAC, health, facility/device registration and lifecycle contracts, and their database policies. Patient/provider/appointment synchronization, upload/pull processing, full OpenAPI generation, and production deployment are not implemented.
- The LAN address is DHCP-assigned and may change. The firewall was not enabled or modified. TCP 5432 must remain private. Docker has restart policy `no`, so run `docker start psql` after a reboot.
- No Git commit or push was made in this task.

## Not implemented (planned milestones)

- [~] Authentication foundation implemented: opaque web/desktop sessions, BCrypt passwords, revocation, CSRF bootstrap, and server authorization; final security verification and role grants remain.
- [x] Hospital, user, membership and role schema/RLS migrations executed and verified locally with PostgreSQL 16.
- [~] Backend CI with separate non-superuser migration/runtime roles and an ephemeral PostgreSQL service is authored with `push`, `pull_request`, and `workflow_dispatch` triggers. Its first GitHub Actions run failed in Ruby setup; R3 corrected setup-ruby version discovery, but a successful run remains outstanding.
- [x] D4.1.1 server-side facility/device registration foundation, lifecycle routes, presenter, audit events, request specs, and OpenAPI definitions.
- [ ] Broader hospital/user/facility administration, desktop synchronization transport, and generated OpenAPI types.

## Decisions required before the first schema/API slice

- [x] Hospital is the tenant/isolation boundary; branches are not a feature; users can have multi-hospital memberships and platform super-admin is a separate global role.
- [ ] Approve the facility/department scope and final role/permission model documented in `docs/architecture.md`.
- [ ] Approve authentication/CSRF/CORS specifics: session semantics, CSRF header name, approved portal origins for `MH_API_ALLOWED_ORIGINS`.
- [x] Approve Row-Level Security keyed on server-derived hospital context and the first schema/migration batch.
- [ ] Approve audit retention/redaction rules for desktop-originated events and the rate-limiting approach.
- [ ] Approve deployment topology and database provisioning (managed Postgres version, backup policy).

## Next milestone

B2 — Authentication and RBAC foundation is implemented locally.

D4.1.1 — Facility and device registration foundation is implemented and verified. D4.1.2 has not started; mandatory engineering reviews for the next contract/schema slice and its security, reliability, and acceptance tests must be completed before advancing.

No synchronization upload/pull route, clinical projection, upload permission, or production deployment is implemented or authorized in this milestone.

## Synchronization history

D4.0.2 reconciliation is pending desktop assessment availability; no synchronization runtime code was added.
D4.0.3 reconciliation is complete against the desktop schema assessment, but the contract remains draft and requires owner approval before D4.1.
D4.0.4 final architecture decisions are documented. Proposed synchronization.upload requires a future permission migration; no synchronization runtime code was added.
D4.0.5 owner approval register is pending owner action. D4.1 implementation is blocked.
D4.0.6 owner-approved D4.1 scope is recorded. Audit synchronization and deferred clinical domains are excluded. Synchronization runtime implementation remains blocked.
D4.0.7 D4.1 technical readiness design is documented. No migration, model, route or permission change was made.
D4.0.8 Final owner decision pack is at [D4.1 Owner Decisions](../docs/synchronization-d4.1-owner-decisions.md). The actual Rails permission catalog validates `synchronization.read` and `synchronization.conflict_resolution`; it does not contain `synchronization.upload`. No permission migration or runtime synchronization change was made. D4.1 remains blocked by owner approvals for projections, device/registration, MRN/reassignment, conflict resolution and retention/resnapshot policy.
D4.0.10 desktop evidence reconciliation is at [D4.0.10 Reconciliation](../docs/synchronization-d4.0.10-reconciliation.md). The actual Rails models and migrations remain limited to hospitals, users, memberships, roles, auth sessions and audit events; no patient/provider/appointment synchronization model exists. The D4.0.9 report was unavailable. D4.1 is still blocked and no Rails or permission change was made.
D4.0.11 final reconciliation is at [D4.0.11 Final Reconciliation](../docs/synchronization-d4.0.11-final-reconciliation.md). The transferred D4.0.9 evidence was byte-verified. Rails still lacks synchronization models and `synchronization.upload`; the runtime permission catalog contains only read/retry/conflict-resolution synchronization permissions. No Rails or permission implementation was added.
D4.0.12 final owner proposal is at [D4.1 Final Owner Approval Proposal](../docs/synchronization-d4.1-final-owner-approval.md). The proposal recommends safe defaults but does not approve or implement synchronization, permissions or role grants. D4.1 remains blocked.
D4.0.14 preserves the historical approved proposal fingerprint SHA-256 `4e2840a6cc703e8168ef79f146bbf7866836cc28f7eb0ba8ab18d649065e2b12`; D4.1.1-R2 separately records approval of the amended governing proposal revision.
D4.1.1 facility/device registration foundation is implemented in Rails. See [device registration contract](../docs/synchronization-device-registration.md) and [D4.1 readiness](../docs/synchronization-d4.1-readiness.md). Migration `20261225004000` is applied in development and test; the latest full RSpec result is 58 examples / 0 failures and RuboCop is 62 files / no offenses. No synchronization upload permission, upload/pull route, clinical projection, desktop change, commit or push was added. D4.1.2 has not started; the corrected GitHub Actions run is outstanding.

## D4.1.1-R2 owner approval and engineering review — 2026-12-25

- The historical proposal fingerprint remains SHA-256 `4e2840a6cc703e8168ef79f146bbf7866836cc28f7eb0ba8ab18d649065e2b12`, exact bytes in Git blob `204602037acb82bec3e8f47bc740639a9077c725`. The owner separately accepted the current amended governing revision SHA-256 `d96f2271c079eca43962188a00479a7b7dec19f500f46fa345969561e46d2713`, exact bytes preserved in blob `9eb10fe1fa884221c45a49a299710e851923883d`. This does not replace the historical record.
- Owner Decisions A–D were explicitly approved on 2026-12-25 and are recorded verbatim in the [approval register](../docs/synchronization-approval-register.md) and [governing proposal](../docs/synchronization-d4.1-final-owner-approval.md). Facilities are centrally provisioned, facility assignment is optional and hospital-bound; D4.1.1 revocation remains terminal; future reactivation needs separate approval, a new epoch and audit evidence; all listed engineering gates must pass before D4.1.2.
- **API contract review: not passed.** Registration reads allowed input fields from merged Rails params although OpenAPI declares a JSON request body. Low-severity contract mismatch, not an authorization bypass. Proposed correction: derive/validate all registration fields from the body only and add a query-parameter rejection spec.
- **Security/schema review: passed.** Development/test use non-superuser roles; facilities/devices have forced RLS and expected hospital-scoped policies; runtime grants are SELECT/INSERT/UPDATE without DELETE; facility/hospital composite FK, source UUID uniqueness, status/epoch checks and audit atomicity were verified. Query-cache contexts are uncached, verified by a new cross-hospital cache regression spec and an isolated probe.
- **Reliability/concurrency review: passed for reviewed behavior.** Focused specs cover concurrent duplicate registration and activation. A separate disposable concurrency probe raced activation/revocation and ended `revoked` with one revoke audit and a matching activation audit when activation serialized first. Pending, revoked, stale-epoch and inactive-facility access were rejected; audit failure rolled state back.
- **CI: outstanding/failed.** GitHub Actions run [51726559981](https://github.com/shyamsarkar/manage_hospital_web/actions/runs/51726559981) at the current committed HEAD failed in Ruby setup before database setup or tests. `ruby-version: backend/.ruby-version` is incompatible with the `backend` action working directory; setup-ruby reported `Unknown engine backend/.ruby` on `ubuntu-26.04`. Proposed correction: use `ruby-version-file: backend/.ruby-version` or a literal version. No successful run is claimed.
- **Migration rollback: passed** in a new disposable PostgreSQL 16.11 container. Refusal with facility/device rows left both tables and rows intact; rollback on empty tables succeeded and migration `20261225004000` reapplied. The disposable container was stopped and removed.
- **OpenAPI validation: not passed.** Both YAML files parsed and all local references resolved. Redocly lint of the implemented `openapi.yaml` reports three errors (missing `servers`, OpenAPI 3.1 `nullable`, absent security declaration on CSRF bootstrap) and two warnings (missing license and missing 4xx response). The draft sync OpenAPI also has two errors (missing `servers`, OpenAPI 3.1 `nullable`) and one missing-license warning. No OpenAPI file was changed; proposed corrections are recorded in the governing proposal.
- **D4.1.2 remains blocked** until API/OpenAPI findings are fixed, a successful actual GitHub Actions run is available, and every Decision D gate passes. These owner decisions are not blanket implementation authorization.

## D4.1.1-R3 API/OpenAPI/CI reconciliation — 2026-12-25

- Registration now requires `application/json`, reads registration attributes exclusively from the request body, rejects registration query keys and unexpected body keys, and returns a controlled 400 for malformed JSON. Request specs cover query-only input, conflicting query/body fields, non-JSON, malformed JSON, and invalid field types. Authentication, authorization, hospital/RLS context, facility policy and lifecycle semantics were preserved.
- Both OpenAPI documents now use 3.1 nullable unions, relative server metadata and `NOASSERTION` license identifiers. YAML parsing/reference resolution and Redocly lint passed. The only explicit linter waiver is the no-input `/api/v1/auth/csrf` operation's inapplicable 4xx heuristic; no error behavior was invented. The sync contract remains a draft with no implemented endpoints.
- `.github/workflows/backend-ci.yml` now relies on setup-ruby's documented version-file discovery using `working-directory: backend`, which reads `backend/.ruby-version`; separate migration/runtime credentials and PostgreSQL/RLS setup remain unchanged. The recorded run [51726559981](https://github.com/shyamsarkar/manage_hospital_web/actions/runs/51726559981) failed before tests at Ruby setup. There is no successful run of the corrected workflow: it is push/PR triggered and no push was made. CI remains outstanding.
- Full RSpec: **58 examples, 0 failures**; RuboCop: **62 files, no offenses**; focused device request specs: **17 examples, 0 failures**; workflow YAML and `git diff --check` passed.
- API and OpenAPI gates passed. D4.1.1 is not accepted as a completed review milestone until CI succeeds. D4.1.2 remains blocked and was not started.
