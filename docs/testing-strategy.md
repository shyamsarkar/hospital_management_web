# Testing strategy

The fixed web stack is React 19, TypeScript, Vite and MUI. Vitest (`5.1.2`) and React Testing Library (`16.3.3`) are configured in `frontend/` for unit and component tests. Playwright is deferred until browser-flow testing against an approved backend test environment (Phase 8).

## Implemented test suite (`frontend/src/test/`)

- `App.test.tsx` (6) — root redirect, shell landmarks, sidebar navigation across all module routes (split into two smaller navigation tests for stability under parallel worker load), breadcrumbs, Login scaffold (no fake auth / empty storage), and NotFound route.
- `ThemeProvider.test.tsx` (2) — light/dark/system mode switching, `data-theme` DOM sync, preference storage, and live OS `matchMedia` change tracking.
- `ResponsiveShell.test.tsx` (6) — desktop sidebar collapse toggle, configurable `left`/`right` sidebar placement, mobile drawer open & Escape-key dismissal, account placeholder menu navigation, and header theme menu switching.
- `Components.test.tsx` (6) — `DataTable` (rows, row click, loading, empty, error), `SearchFilterBar` (clear, reset), `PaginationBar` (1-indexed page changes), `ConfirmDialog` (confirm/cancel/danger tone), `FormTextField`/`FormSelectField` (React Hook Form + Zod validation), `StatusBadge`, and `NotificationProvider` snackbar.
- `States.test.tsx` (6) — `LoadingState`, `ErrorState` (with retry and request ID), `EmptyState`, `ErrorBoundary`, `ProtectedRoute` placeholder, and `MockDataBanner`.
- `core.test.ts` (5) — integer-paise INR formatting, ISO timestamp formatting, normalized HTTP error mapping (`401`–`503`), API client `withCredentials: true`, and UI-only permission helpers.
- `HospitalsPage.test.tsx` (4) — synthetic banner, listing, search/status filter, Add Hospital form validation & in-memory submit, detail dialog, status confirmation, and empty browser storage check.
- `UsersPage.test.tsx` (3) — synthetic listing, hospital/status filters, Add User validation & in-memory submit, deactivation confirmation.
- `RolesPermissionsPage.test.tsx` (2) — role listing, grouped illustrative catalogue, system-role read-only guard, custom role type filter, creation form validation & permission selection.
- `DevicesPage.test.tsx` (2) — device listing, hospital/sync/status presentation, status filter, detail dialog, preview revocation confirmation.
- `SynchronizationPage.test.tsx` (5) — synthetic banner, summary metrics (attention status, connected/disconnected/pending/failed counts), device and history table presence, failed-status history filter with reset and next-page pagination, device and record detail dialogs with explicit no-retry notices and "Show in history" cross-filtering, selectable loading/empty/unavailable preview states, invalid date-range error state, and empty browser storage checks.
- `ReportsPage.test.tsx` (4) — synthetic banner and export-unavailable notice, fixture-count summary metrics, tab switching with report search/reset and per-tab tables, selectable loading/empty/unavailable preview states, invalid date-range error state, and empty browser storage checks.
- `AuditLogsPage.test.tsx` (5) — synthetic banner and desktop-events notice, audit rows, search filter with reset, denied-result filter with row-count assertions, explicit desktop-events-unavailable state, selectable loading/empty/unavailable preview states, read-only detail dialog (no edit/delete actions), and empty browser storage checks.

Latest verified run (2026-12-23, green-baseline session): `npm run test` executed twice — **13 test files / 56 tests passed in both runs**; `npx tsc --noEmit -p tsconfig.app.json`, `npx tsc --noEmit -p tsconfig.node.json`, `npm run lint`, `npm run format:check`, and `npm run build` all exited `0` in the same session (production bundle: single 949.52 kB / 285.79 kB gzip chunk). An earlier recorded "all gates passed (10 files / 41 tests)" claim had become stale after later feature work introduced unused imports and unformatted files; both defects were fixed (not suppressed) before this run.

**Manual visual verification note:** Automated browser verification at `1280×800` and `390×844` was blocked because Chrome remote debugging was unavailable (`/home/shyam/.config/google-chrome/DevToolsActivePort` not found). Visual desktop/mobile inspection in light and dark themes remains pending.

## Layers

- **Unit:** permission helpers, API error mapping, pagination/filter utilities, integer-paise formatting, date formatting, theme resolution.
- **Component:** forms and validation display, accessible tables, loading/empty/error/forbidden states, dialogs, responsive navigation, theme controls.
- **Integration/contract:** generated types and representative client behavior against the reviewed OpenAPI contract or controlled test server. Do not claim mocked tests prove the API is implemented.
- **Playwright:** login/session expiry/logout, tenant context change, permission-denied behavior, and representative admin workflows once backend test environment exists.
- **Quality:** lint, strict typecheck, production build, keyboard/accessibility checks, viewport checks, and performance review.

## Security and data safeguards

Tests must verify no token is stored in JS storage, tenant context changes clear scoped cached data, 401/403 errors are handled, and sensitive payloads are not logged. Use synthetic non-PHI fixtures only. Backend teams own authorization, tenant isolation and RLS verification; frontend tests only verify client behavior.

## Release gate

All test commands are configured in `frontend/package.json` (`typecheck`, `lint`, `format:check`, `test`, `test:watch`, `build`). Two verification layers must be kept distinct:

- **Local checks (verified):** both TypeScript project typechecks (`tsconfig.app.json`, `tsconfig.node.json`), ESLint, the Prettier format check, the full Vitest suite, and the production build have all exited `0` in the current verified baseline on the development machine.
- **Automated CI (implemented, not yet executed):** `.github/workflows/frontend-ci.yml` runs on every push to `main` and every pull request targeting `main` on an Ubuntu runner with Node 22 LTS and npm caching keyed on `frontend/package-lock.json`. It installs with `npm ci` and then runs the same gates — both `tsc --noEmit` project checks, `lint`, `format:check`, `test`, and `build` — from `frontend/` with `permissions: contents: read` and no suppressed failures. The workflow YAML is locally validated and every referenced script and path exists, but no GitHub Actions run has yet completed successfully; CI must not be recorded as passing until one does.

Critical flows pass in CI, API contract revision is recorded, and accessibility defects affecting operation are resolved before release. Mocked or scaffold unit/component tests do not verify any Rails API behavior.
