# HMS Web Admin Portal

React 19 administration portal for the Hospital Management System's planned Rails control plane. Phase 2 foundation setup and the responsive application shell live in [`frontend/`](frontend/). No live Rails backend integration exists yet.

The portal serves tenant/hospital administrators and platform super administrators through a planned Rails REST API. Clinical workflows and offline-first operation belong to the separate Tauri + Rust + SQLCipher desktop application in `../hospital_management` (not present in this local workspace during Phase 2 setup).

## Quick start (Phase 2 shell)

```bash
cd frontend
npm install
npm run dev
```

Available scripts inside `frontend/`:

- `npm run dev` — start Vite dev server
- `npm run typecheck` — strict TypeScript check (`tsconfig.app.json` and `tsconfig.node.json`)
- `npm run lint` — ESLint check
- `npm run format` / `npm run format:check` — Prettier formatting
- `npm run test` — run Vitest unit and component tests once
- `npm run test:watch` — run Vitest in watch mode
- `npm run build` — TypeScript project build + Vite production build
- `npm run preview` — preview production build locally

## Start here

1. [Product overview](docs/overview.md)
2. [Architecture and application boundaries](docs/architecture.md)
3. [Requirements and module index](docs/requirements.md)
4. [Frontend architecture](docs/frontend-architecture.md)
5. [Design system and provisional token status](docs/frontend-design-system.md)
6. [API dependencies and contract status](docs/frontend-api-integration.md)
7. [Testing strategy](docs/testing-strategy.md)
8. [Development roadmap](docs/development-roadmap.md)
9. [Current progress and open decisions](progress.md)

The sibling `../hospital_management/docs/api-design.md` is a proposed control-plane API reference. The in-monorepo Rails backend currently provides only the foundation API; no generated/reviewed OpenAPI document or portal feature endpoint has been verified. Documented endpoint paths are dependencies, not claims of implementation. Frontend feature integration requires owner approval of a versioned API contract first. See [API integration](docs/frontend-api-integration.md) and [problem.md](problem.md) for details.
