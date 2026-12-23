# AGENTS.md — HMS Web Admin Portal

This repository contains planning documentation for the React admin portal. Read [frontend architecture](docs/frontend-architecture.md), [problem.md](problem.md), and [progress.md](progress.md) before work. The nearby `../hospital_management` repository is the Tauri desktop application. Its `docs/api-design.md` is a proposed control-plane API reference; the Rails backend and generated OpenAPI contract were not present at the time of this documentation review.

## Product scope

- This is a small administration portal for tenant/hospital administration and platform super-admin control-plane operations.
- The clinical app is Tauri 2 + React + Rust + SQLCipher in `../hospital_management`. Clinical, patient, appointment, consultation, billing, IPD, pharmacy and lab screens stay there and use Tauri commands.
- Do not add clinical workflows to this portal without an explicit product requirement.
- Rails is the planned central authority for shared data, authentication, authorization and tenant boundaries. Do not claim it or any API is implemented based only on a document.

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
10. Do not modify the desktop or backend repositories during portal work unless explicitly requested.

## Fixed stack

React 19, strict TypeScript, Vite, MUI, React Router, TanStack Query, Axios, React Hook Form, Zod, Recharts and Vitest. React Testing Library and Playwright are the component and browser-flow test tools. Use these documented dependencies; any additional major dependency still requires owner approval.

## Commands

No application/package scripts exist yet. Planned commands after foundation setup: `npm run dev`, `npm run build`, `npm run test`, `npm run lint`, `npm run typecheck`.
