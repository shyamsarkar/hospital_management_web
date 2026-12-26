# progress.md

_Last updated: 2026-12-25_

## Confirmed technical baseline

- [x] `frontend/` is initialized with React 19 (`19.3.1`), strict TypeScript (`5.9.3`), Vite (`8.4.5`), Material UI (`7.3.11`), Emotion, React Router (`7.18.8`), TanStack Query (`5.108.9`), Axios (`1.23.0`), React Hook Form (`7.94.0`), Zod (`4.6.7`), ESLint (`10.17.0`), Prettier (`3.10.3`), Vitest (`5.1.2`), and React Testing Library (`16.3.3`).
- [ ] Deferred dependencies not yet installed for Phase 2: Recharts (Phase 4+ charts), Playwright (Phase 8 E2E), `openapi-typescript` (after approved OpenAPI spec exists).
- [x] Clinical workflows and offline-first local data belong to the separate Tauri + Rust + SQLCipher desktop application in `../hospital_management` (not cloned locally in this workspace).
- [x] The portal's Rails control plane includes a device-registration OpenAPI contract; frontend integration and generated API types remain pending.
- [x] Browser auth is specified as server-managed cookie session; UI permission checks are not authorization.
- [x] Tenant context is not authority; backend validation and authorization are required.
- [x] No PHI in browser storage, URLs, logs or telemetry; SaaS money uses integer paise (helper implemented in `frontend/src/lib/formatters.ts`).
- [x] Repository consolidated into a monorepo: `frontend/` (React portal) and `backend/` (Rails control plane). The specified former sibling path `/home/shyam/Projects/hospital_management_api` is absent; the Rails app is present under `backend/`.
- [x] Rails control plane foundation in `backend/` includes authentication/RBAC and the D4.1.1 facility/device registration foundation. Development and test databases use forced RLS for facilities/devices and runtime grants exclude DELETE. The latest full backend suite passes 58 examples; RuboCop reports no offenses across 62 files.
- [~] D4.1.1-R2 recorded owner approval of the governing amended proposal and four explicit decisions (2026-12-25); the historical SHA-256 remains separately preserved. At R2, API/OpenAPI and CI findings remained blockers; R3 resolved API/OpenAPI and corrected Ruby version discovery. The corrected GitHub Actions run is still outstanding; D4.1.2 remains blocked and is not authorized by these decisions.
- [~] D4.1.1-R3 (2026-12-25): registration now uses JSON-body-only fields and rejects registration query parameters, malformed/non-JSON/invalid inputs are covered, both OpenAPI documents pass Redocly with one narrow documented CSRF heuristic waiver, full RSpec is 58/0, and RuboCop is 62 files/no offenses. CI now lets setup-ruby discover `backend/.ruby-version` from the configured backend working directory. Actual CI success remains outstanding because the corrected workflow has not run; no push was made. See [D4.1.1 readiness](docs/synchronization-d4.1-readiness.md) and [approval register](docs/synchronization-approval-register.md).
- [x] B1 local server readiness verified on Ubuntu 24.04.5: active `enp3s0` interface has DHCP address `10.42.0.44/24`; Rails development binds to `0.0.0.0:3000` and returned HTTP 200 with a connected Docker database when addressed through that LAN IP from this host. Laptop-to-server connectivity remains untested. Docker PostgreSQL is published only on `127.0.0.1:5432`; the accidentally installed host server package/cluster has been removed. UFW is inactive; no firewall rules were changed. See [server/network setup](backend/docs/server-network-setup.md).
- [x] Pre-deployment fresh-start naming adopted: product `Manage Hospital`, Rails module `ManageHospitalApi`, databases `manage_hospital_api_{development,test,production}`, roles `mh_migrator`/`mh_api`, `mh_*` RLS functions, `MH_API_*` env vars, cookies `mh_session`/`mh_csrf`/`_mh_internal`, theme key `mh.admin.theme`, frontend package `manage-hospital-web`. Old `hms_`-initialized databases are intentionally unsupported; fresh database initialization is required and no historical production migration is provided. Desktop crate `hms-core` remains unchanged.
- [x] Hospital is the tenant/isolation boundary; branches are out of scope; users may hold multiple hospital memberships; super-admin is global; RLS uses server-derived hospital context. Remaining backend decisions are tracked in [backend/progress.md](backend/progress.md).

These are the current technical baseline, not a statement that the owner has approved every product, design-token, or backend choice.

## Completed Phase 2 implementation (`frontend/`)

- [x] Strict TypeScript, Vite path alias (`@/*`), ESLint, Prettier, `.env.example`, and root `.gitignore` configured.
- [x] Provisional MUI light/dark/system theme (`ThemeProvider`) mapped from locally inspected `../princess_computer/desktop/src/App.css` candidate tokens (`tokens.ts`), pending formal owner approval (`../hospital_management/docs/ui-theme-reuse.md` was unavailable locally).
- [x] Responsive application shell: `AppLayout`, `AppHeader`, `AppSidebar` (configurable `left` | `right` via `candidateLayoutTokens.sidebarPosition` / prop; final position pending approval), `PageContainer`, `PageHeader`, `ErrorBoundary`, `NotificationProvider` (MUI Snackbar + Alert), and `ProtectedRoute` placeholder.
- [x] Reusable UI components: `DataTable`, `SearchFilterBar`, `PaginationBar`, `ConfirmDialog`, `FormTextField`/`FormSelectField` (React Hook Form + Zod ready), `StatusBadge`, `LoadingState`, `ErrorState`, `EmptyState`, `MockDataBanner`, and `ModuleScaffoldCard`.
- [x] Route scaffolds without fake auth or live API claims: `/login`, `/dashboard`, `/hospitals`, `/users`, `/roles-permissions`, `/devices`, `/synchronization`, `/reports`, `/audit-logs`, `/settings` (with working local Light/Dark/System appearance control), and `*` not-found fallback.
- [x] Clean API client abstraction (`src/api/`) using `withCredentials: true`, in-memory `X-Tenant-Id` hint helper, CSRF token provider hook, and normalized error mapping — strictly separated from synthetic fixtures (`src/mocks/`, disabled by default).
- [x] Initial verification during foundation setup: `npm run typecheck`, `npm run lint`, `npm run test`, and `npm run build` passed at that point (6 files / 30 tests). Superseded by later runs; see the green-baseline entry below for the currently verified state.

## Completed core admin module UI (synthetic in-memory previews only)

- [x] Shared domain/service port placeholders (`frontend/src/api/contracts.ts`, unverified — zero live endpoints), isolated synthetic fixtures (`frontend/src/mocks/adminFixtures.ts`, reserved `.invalid` emails, never persisted to browser storage), and shared `DetailFieldList` component.
- [x] **Hospitals** (`frontend/src/features/hospitals/`): listing, search, status filter, pagination, detail dialog, add/edit forms with Zod validation, active/inactive status confirmation dialog, explicit `MockDataBanner`.
- [x] **Users** (`frontend/src/features/users/`): listing, search, status/hospital filters, pagination, detail dialog, add/edit forms with Zod validation, active/inactive confirmation dialog, explicit `MockDataBanner`.
- [x] **Roles & Permissions** (`frontend/src/features/roles/`): role listing, search, system/custom filter, grouped illustrative permission catalogue, detail dialog (read-only notice for system roles), custom role create/edit form (`useWatch` checkboxes, Zod validation), explicit `MockDataBanner`.
- [x] **Devices** (`frontend/src/features/devices/`): device listing, search, status/hospital filters, pagination, detail dialog with hospital/epoch/sync/license/last-seen presentation, local-preview revoke confirmation dialog, explicit `MockDataBanner`.
- [x] **Synchronization** (`frontend/src/features/synchronization/`): read-only synthetic preview with overall/connection/pending/failed summary cards (empty telemetry shown as "No telemetry", never healthy), device synchronization table, recent activity, filterable and paginated history (status/hospital/device/date-range), device and record detail dialogs with explicit no-retry notices, and selectable loading/empty/unavailable preview states.
- [x] **Reports** (`frontend/src/features/reports/`): tabbed fixture-derived summaries for hospitals/users/devices/synchronization with UTC-day date-range validation, search, pagination, an explicit export-unavailable notice, and selectable preview states.
- [x] **Audit Logs** (`frontend/src/features/audit/`): read-only synthetic control-plane event table with search, event-type/hospital/result/source/date filters, pagination, detail dialog, and an explicit desktop-events-unavailable state; records cannot be edited or deleted.
- [x] Green-baseline verification passed (2026-12-23, later session): `npm run test` run twice — **13 test files / 56 tests passed both times** (~15–17 s per run, including page-level tests for Reports, Audit Logs and Synchronization); `npx tsc --noEmit -p tsconfig.app.json` and `-p tsconfig.node.json`, `npm run lint`, `npm run format:check`, and `npm run build` all exited `0` in the same session. Production bundle: single `dist/assets/index-BoEkHo-d.js` at **949.52 kB (285.79 kB gzip)**.
- [x] Test-suite stabilization: the previous single 8-route navigation test timed out at 5 s under full-suite worker load; it was split into two smaller tests (no timeout increase), and the full suite now passes repeatedly.
- [x] Repository hygiene: root `.gitignore` now also ignores `*.tsbuildinfo`; `node_modules/`, `dist/`, and `.env*` (except `.env.example`) remain ignored.
- [x] CI workflow implemented (W1.1) at `.github/workflows/frontend-ci.yml`: triggers on push to `main`, pull requests targeting `main`, and manual `workflow_dispatch`; Ubuntu runner with Node 22 LTS (satisfies Vite 8's `^20.19.0 || >=22.12.0` engine range) and npm caching keyed on `frontend/package-lock.json`; installs with `npm ci` and then runs both `tsc --noEmit` project checks, `lint`, `format:check`, `test`, and `build` from `frontend/`, with `permissions: contents: read` and no suppressed failures. The workflow YAML is locally validated and all referenced scripts/paths verified; a successful GitHub Actions execution has not yet been recorded.
- [ ] **Manual browser verification pending:** Chrome DevTools remote debugging was unavailable (`/home/shyam/.config/google-chrome/DevToolsActivePort` missing), so live desktop/mobile visual verification remains to be run by the owner or once remote debugging is enabled.

## Proposed architectural decisions

- [x] Rails/PostgreSQL as central authority for shared identity, hospital-scoped control-plane data and synchronization coordination.
- [x] Separate hospital-admin and global platform-super-admin authority.
- [ ] Princess Computer visual identity mapped into the portal's MUI theme system (provisional candidate tokens implemented; formal approval pending).
- [ ] Desktop clinical workflows remain out of the web portal.

## Pending owner approval

- [~] Product scope and actor model: hospital is the isolation boundary, no branches, multi-hospital memberships and global super-admin are confirmed; facility scope and permission codes remain pending.
- [ ] `../hospital_management/docs/ui-theme-reuse.md` cross-check, Princess Computer source revision, asset/logo reuse, final web design tokens, font distribution strategy, and web sidebar side (currently left, provisional).
- [ ] Deployment provider, environment topology, supported browsers, notification/toast component choice, and timezone display policy.
- [ ] Approval of the proposed architecture and API contract ownership/process.

## Backend-dependent decisions and blockers

- [ ] Rails exists only at foundation level; no reviewed OpenAPI specification or portal endpoint is verified as live.
- [ ] Backend owner/location, delivery schedule, versioned OpenAPI source and test environment.
- [ ] Auth/session cookie, CSRF, CORS, MFA, expiry and revocation behavior.
- [ ] Permission codes/grants, membership/facility scope and platform authorization activation.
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
- [x] Updated README, progress, problem, frontend architecture, design system and testing strategy to reflect Phase 2 foundation implementation.

## Remaining Phase 2 items before closing

- [ ] Confirm Phase 1 product scope and Princess Computer design-token/sidebar/font approvals (`D1`, `D3`).
- [ ] Verify a successful GitHub Actions run of `.github/workflows/frontend-ci.yml` (implemented locally; no remote run recorded yet) and commit the working tree so CI has code to validate.
- [ ] Consider route-level lazy code-splitting to reduce the single JS bundle (**949.52 kB minified / 285.79 kB gzip** after the latest verified build; Vite emits a >500 kB chunk warning).
- [ ] Generate OpenAPI types when a reviewed backend OpenAPI document becomes available (`W1.3`).

## Next implementation phase

**D4.1.1 facility/device registration foundation is implemented and verified.** D4.1.2 has not started. The next slice must complete its contract, authorization/schema, reliability/concurrency, and acceptance reviews before implementation advances. No patient/provider/appointment synchronization, upload permission, synchronization transport, desktop change, or production deployment is part of D4.1.1.

### D4.0 decision and approval history

D4.0 synchronization architecture and its reconciliation with the desktop SQLCipher schema assessment are documented. The assessment establishes 44 application tables, UUIDv7 entity identifiers, integer record versions, and a 100-event/512 KB outbox. Consultations, prescriptions, laboratory, pharmacy, billing, IPD and live bed state remain deferred.
D4.0.4 final decisions separate desktop local versions, acknowledged base server versions and Rails server versions. The proposed D4.1 scope is facility/device mapping, providers, patients, appointments/history and redacted audit metadata. Owner approval is still required.
D4.0.5 owner approval register is prepared at `docs/synchronization-approval-register.md`. No owner decision is marked approved, and D4.1 implementation remains blocked.
D4.0.6 owner instruction recorded: facility/device mapping, providers, patients, appointments/history, the three-version model, Rails hospital authority and local-only auth/RBAC are APPROVED. Audit/access synchronization and deferred clinical domains are DEFERRED. Upload permission, exact projections, device contract, MRN collision workflow, idempotency/cursor retention and conflict UI remain PROPOSED/BLOCKED.
D4.0.7 technical readiness documents define provider/patient/appointment projections, device registration, atomicity, idempotency and resnapshot design. D4.1 implementation remains blocked by exact projection, permission, registration and conflict-workflow approvals.
D4.0.8 owner decision pack: [D4.1 Owner Decisions](docs/synchronization-d4.1-owner-decisions.md) separates already approved D4.0 scope, technical recommendations and outstanding owner approvals. Recommended defaults include 30-day idempotency and bounded cursor retention, explicit resnapshot, no automatic sensitive merge/MRN merge, and human-reviewed conflicts. D4.1 remains blocked; no synchronization runtime files or schemas were changed.
D4.0.10 reconciliation: [D4.0.10 Reconciliation](docs/synchronization-d4.0.10-reconciliation.md) reconciles the task-supplied D4.0.9 findings and committed desktop assessment with the approved multi-desktop architecture. The D4.0.9 report path was unavailable. D4.1 remains blocked; no runtime, migration, permission or frontend code changed.
D4.0.11 final reconciliation: [D4.0.11 Final Reconciliation](docs/synchronization-d4.0.11-final-reconciliation.md) verifies the transferred 523-line/28,651-byte D4.0.9 report and SHA-256 `bd5eafd187a64e17ac059cebb08eca076b08d098a253591f906c44774ad1a65d`. Verified desktop evidence confirms outbox behavior and missing central mapping/replay authority. D4.1 remains blocked; no runtime implementation was added.
D4.0.12 final owner proposal: [D4.1 Final Owner Approval Proposal](docs/synchronization-d4.1-final-owner-approval.md) gives one concise safe default for each remaining D4.1 decision. It does not record owner approval or authorize implementation. D4.1 remains blocked.
D4.0.13 proposal amendment: [D4.1 Final Owner Approval Proposal](docs/synchronization-d4.1-final-owner-approval.md), [approval register](docs/synchronization-approval-register.md) and [readiness document](docs/synchronization-d4.1-readiness.md) now cover 30-day receipt/cursor retention and recovery, offline appointment confirmation and transactional overlap enforcement, source-ID attribution, the rechecked permission catalog, aggregate-scoped version semantics and staged approval gates. No new approval or runtime, migration or permission change was made; D4.1 remains blocked.
D4.0.14 owner approval: the original approved proposal bytes are preserved at SHA-256 `4e2840a6cc703e8168ef79f146bbf7866836cc28f7eb0ba8ab18d649065e2b12`. D4.1.1-R2 separately records owner acceptance of the amended governing proposal revision (SHA-256 `d96f2271c079eca43962188a00479a7b7dec19f500f46fa345969561e46d2713`) and four decisions; see [approval register](docs/synchronization-approval-register.md).
D4.1.1 facility/device registration is implemented in Rails. See [device registration contract](docs/synchronization-device-registration.md) and [D4.1 readiness](docs/synchronization-d4.1-readiness.md). Migration `20261225004000` is applied in development and test; the latest full RSpec run is 53 examples / 0 failures and RuboCop is 62 files / no offenses. No synchronization upload permission, upload/pull route, clinical projection, desktop change, commit or push was added.
