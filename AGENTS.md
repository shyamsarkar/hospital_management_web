# AGENTS.md — HMS Web Monorepo (Portal + Control Plane)

This repository is a monorepo: `frontend/` holds the React admin portal and `backend/` holds the Rails API control plane. Read [frontend architecture](docs/frontend-architecture.md), [backend progress](backend/progress.md), [problem.md](problem.md), and [progress.md](progress.md) before work. The nearby `../hospital_management` repository is the Tauri desktop application; its `docs/api-design.md` is a proposed control-plane API reference, not an approved contract. The Rails backend under `backend/` is implemented at foundation level (`/api/v1/health`, versioned routing, error envelopes, env-driven PostgreSQL configuration); authentication, resources, and the OpenAPI contract do not exist yet.

## Product scope

- This is a small administration portal for tenant/hospital administration and platform super-admin control-plane operations.
- The clinical app is Tauri 2 + React + Rust + SQLCipher in `../hospital_management`. Clinical, patient, appointment, consultation, billing, IPD, pharmacy and lab screens stay there and use Tauri commands.
- Do not add clinical workflows to this portal or the backend without an explicit product requirement.
- Rails (`backend/`) is the planned central authority for shared data, authentication, authorization and tenant boundaries. Only claim implemented behaviour that is backed by code and passing tests in `backend/`.

## Security and product rules

1. Never send or trust `tenant_id` from UI state as authority. `X-Tenant-Id` is only a context hint; server validates membership and decides access.
2. Hiding a button is UX, not security. Backend enforces authorization; UI mirrors permissions supplied by current-user API.
3. No PHI in `localStorage`, `sessionStorage`, URLs, query strings, console logs, or analytics/error-reporting payloads.
4. Browser authentication is a server-managed `httpOnly` cookie session; never store tokens in JS-accessible storage. CSRF/CORS/session details must follow Rails contract.
5. SaaS money arrives as integer paise; use one shared formatter and never floating-point arithmetic.
6. Generate API types from a reviewed backend OpenAPI document where available (`openapi-typescript`); do not invent a completed API contract.
7. Accessibility and responsive layout are required for every screen.
8. Use Vitest, React Testing Library and Playwright as planned test layers once the app exists.
9. Work one task from `problem.md` at a time, update `progress.md`, and ask before adding major dependencies.
10. Keep changes scoped to one side of the monorepo per task (`frontend/` or `backend/`) unless a task explicitly spans both, and never modify the separate desktop repository unless explicitly requested.

## Fixed stack

Frontend (`frontend/`): React 19, strict TypeScript, Vite, MUI, React Router, TanStack Query, Axios, React Hook Form, Zod, Recharts and Vitest, with React Testing Library and Playwright as the component and browser-flow test tools. Backend (`backend/`): Rails 8.1 API-only, PostgreSQL, RSpec, and RuboCop. Use these documented dependencies; any additional major dependency still requires owner approval.

## Commands

Frontend, run inside `frontend/`: `npm run dev`, `npm run build`, `npm run test`, `npm run lint`, `npm run typecheck`, `npm run format:check`. Backend, run inside `backend/`: `bin/rails server`, `bin/rails db:prepare`, `bundle exec rspec`, `bundle exec rubocop`. CI runs the frontend gates via `.github/workflows/frontend-ci.yml`; backend CI is not added yet.
