# Frontend architecture — HMS Admin Portal

**Status:** Phase 2 foundation shell implemented in `frontend/` (no live Rails backend integration). This repository is the React administration portal for the Rails control plane. It is not the clinical hospital application.

## Application boundaries

| Application | Responsibility | Communication |
|---|---|---|
| Rails control plane (`backend/`, foundation implemented) | Central authority for identity, authorization, tenant metadata, facilities, devices, licensing, sync/backup metadata and audit data | Versioned JSON REST API; PostgreSQL is authoritative for shared data |
| This web portal (`frontend/`) | Tenant administration and platform super-admin operations | HTTPS requests to documented Rails APIs; requires connectivity for normal operation |
| Tauri desktop application (`../hospital_management/`) | Clinical workflows and offline-first local operations | React UI calls Rust through Tauri commands; Rust owns SQLCipher access and sync transport |

Do not add clinical, patient, appointment, consultation, billing, IPD, pharmacy or lab workflows to this portal without a new explicit product decision. Desktop data remains usable offline; portal operations depend on backend connectivity. Desktop synchronization and conflict policies are owned by the desktop/backend contract, not reimplemented in the browser.

## Web stack

The fixed stack is React 19, strict TypeScript, Vite, Material UI, React Router, TanStack Query, Axios, React Hook Form, Zod, Recharts and Vitest. React Testing Library is used for component tests and Playwright for key browser flows. API types should be generated from the backend OpenAPI document with `openapi-typescript` once a reviewed specification exists. These libraries are the agreed documentation baseline; exact package versions are selected during initialization.

## Implemented Phase 2 structure (`frontend/src/`)

```text
frontend/src/
  app/
    App.tsx
    providers/    # AppProviders, ThemeProvider (light/dark/system), NotificationProvider (Snackbar/Alert)
    router/       # AppRouter, routeConfig
    theme/        # provisional tokens.ts (incl. configurable sidebarPosition), createAppTheme.ts
    layout/       # AppLayout, AppHeader, AppSidebar (left/right configurable), PageContainer, PageHeader
  api/            # Axios client (withCredentials, X-Tenant-Id hint, CSRF hook), errors, queryClient, provisional types
  components/     # DataTable, SearchFilterBar, PaginationBar, ConfirmDialog, FormFields, StatusBadge, ProtectedRoute placeholder, ErrorBoundary, LoadingState, ErrorState, EmptyState, MockDataBanner, ModuleScaffoldCard
  lib/            # typed runtime config, integer-paise/timestamp formatters, UI-only permission helpers
  mocks/          # isolated synthetic fixtures (disabled by default via env flag)
  pages/          # Login, Dashboard, Hospitals, Users, RolesPermissions, Devices, Synchronization, Reports, AuditLogs, Settings, NotFound scaffolds
  test/           # Vitest + RTL setup, helpers, unit and component tests
```

`Recharts`, `Playwright`, and `openapi-typescript` are part of the agreed stack baseline but intentionally deferred until Phases 4+, 8, and approved OpenAPI delivery respectively. No Redux is installed.

Keep tenant-admin and platform-admin route trees distinct. Feature code may present permissions from `/auth/me`, but every protected operation remains server-authorized. Tenant selection is contextual UI state only; the server validates membership and derives authority. See [authentication](authentication.md), [authorization](authorization.md), and [multi-tenancy](multi-tenancy.md).

## State and data rules

- Treat Rails as the source of truth for shared data. Do not fabricate demo metrics as live dashboard data.
- Keep server data in the query cache with explicit stale/loading/error states. Keep transient UI state local where possible.
- Use cookie credentials for web authentication. Never put session tokens in JavaScript storage.
- No PHI in browser storage, URLs/query strings, logs, analytics or error reports. This portal is not intended to expose clinical records.
- SaaS money is integer paise; use one shared formatter and never calculate money with floating point.
- Tenant id may be sent as `X-Tenant-Id` context hint only. Do not authorize based on it.
- Validate user input in the browser for usability and again on the server for security.

## Responsive and accessible behavior

All screens must work at narrow and wide viewports, support keyboard operation, visible focus, semantic labels, accessible dialogs and tables, reduced motion, and usable status/error announcements. Charts need text summaries or tabular alternatives. Theme contrast must be checked in both light and dark themes.

## Implementation gates

Independent foundation work can start without a backend: initialize React, configure TypeScript, map approved design tokens to MUI, establish routing, build the application shell and reusable UI components. Backend-dependent work (login, user/hospital administration, roles/permissions, dashboard data, devices, sync monitoring, reports and audit logs) must not assume endpoints are available. It requires the API contract approval gate in [API integration](frontend-api-integration.md). Follow [development roadmap](development-roadmap.md), [testing strategy](testing-strategy.md) and [security requirements](security.md).
