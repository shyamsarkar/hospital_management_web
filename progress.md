# progress.md

_Last updated: 2026-12-25_

## Confirmed technical baseline

- [x] `frontend/` is initialized with React 19 (`19.3.1`), strict TypeScript (`5.9.3`), Vite (`8.4.5`), Material UI (`7.3.11`), Emotion, React Router (`7.18.8`), TanStack Query (`5.108.9`), Axios (`1.23.0`), React Hook Form (`7.94.0`), Zod (`4.6.7`), ESLint (`10.17.0`), Prettier (`3.10.3`), Vitest (`5.1.2`), and React Testing Library (`16.3.3`).
- [ ] Deferred dependencies not yet installed for Phase 2: Recharts (Phase 4+ charts), Playwright (Phase 8 E2E), `openapi-typescript` (after approved OpenAPI spec exists).
- [x] Clinical workflows and offline-first local data belong to the separate Tauri + Rust + SQLCipher desktop application in `../hospital_management` (not cloned locally in this workspace).
- [x] The portal communicates with the in-monorepo Rails REST control plane once approved APIs exist; the Rails foundation is implemented, but no reviewed OpenAPI specification or portal endpoint integration exists.
- [x] Browser auth is specified as server-managed cookie session; UI permission checks are not authorization.
- [x] Tenant context is not authority; backend validation and authorization are required.
- [x] No PHI in browser storage, URLs, logs or telemetry; SaaS money uses integer paise (helper implemented in `frontend/src/lib/formatters.ts`).
- [x] Repository consolidated into a monorepo: `frontend/` (React portal) and `backend/` (Rails control plane). The backend was moved from the former sibling `hospital_management_api` repository with byte-identical content; that repository had no commits, so no history was lost, and the empty Git metadata was dropped.
- [x] Backend foundation implemented in `backend/` (Rails 8.1.4 API-only, Ruby 4.0.1, PostgreSQL configured through environment variables): `/api/v1` versioned routing with an `X-Api-Version` header, `GET /api/v1/health` reporting database connectivity, centralized JSON error envelopes, allowlist-only CORS and an intentionally empty seeds file. An initial UUID migration for hospitals, global users, hospital roles and memberships includes forced PostgreSQL RLS plus transaction-local server context; it is authored but unexecuted because no PostgreSQL server is reachable. RSpec and RuboCop pass locally, with database-backed examples pending PostgreSQL.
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
- [x] CI workflow implemented (W1.1) at `.github/workflows/frontend-ci.yml`: triggers on push to `main` and pull requests targeting `main`; Ubuntu runner with Node 22 LTS (satisfies Vite 8's `^20.19.0 || >=22.12.0` engine range) and npm caching keyed on `frontend/package-lock.json`; installs with `npm ci` and then runs both `tsc --noEmit` project checks, `lint`, `format:check`, `test`, and `build` from `frontend/`, with `permissions: contents: read` and no suppressed failures. The workflow YAML is locally validated and all referenced scripts/paths verified; a successful GitHub Actions execution has not yet been recorded.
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

Complete the remaining portal-foundation sign-offs and provision PostgreSQL plus backend CI. Run the authored hospital-isolation migration and database-backed RLS tests before beginning live authentication work, which still requires the reviewed initial OpenAPI contract and test environment. Track individual tasks in [problem.md](problem.md) and the [development roadmap](docs/development-roadmap.md).
