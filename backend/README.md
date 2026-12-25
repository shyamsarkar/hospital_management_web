# Hospital Management System API (Rails)

Central control-plane backend for the Hospital Management System. This directory (`backend/`) inside the `hospital_management_web` monorepo contains the Rails 8.1 API-only application with PostgreSQL that will serve the React admin portal (`../frontend`) and, in later milestones, synchronize with the offline-first Tauri desktop application. Clinical workflows stay in the desktop application; this backend owns shared identity, tenant, control-plane, and audit data.

## Status

Foundation milestone only. Implemented and locally verified:

- Rails 8.1.4 API-only application skeleton with a minimal framework set.
- `/api/v1` versioned routing namespace with a version response header.
- `GET /api/v1/health` reporting API status, application name, API version, and PostgreSQL connectivity status (HTTP 200 when connected, HTTP 503 when the database is unreachable).
- Centralized JSON error envelopes (`error.code`, `error.message`, `error.request_id`) for unmatched API routes, record-not-found, parameter-missing, and unexpected failures.
- Environment-variable-driven PostgreSQL configuration for development, test, and production.
- CORS middleware installed only when `HMS_API_ALLOWED_ORIGINS` lists approved portal origins.
- An authored UUID migration for hospitals, global users, hospital roles and memberships, including forced PostgreSQL RLS and transaction-local server context. It awaits a reachable PostgreSQL server for execution and verification.
- RSpec request/presenter/service/context specs (25 examples; 7 database-backed examples pending until PostgreSQL is available) and a clean RuboCop run.

Not implemented (planned, owner approval required): authentication, RBAC enforcement, verified hospital-isolation enforcement, hospital/user resources, audit logging, rate limiting, desktop sync transport, OpenAPI contract generation.

## Requirements

- Ruby 4.0 (`ruby-4.0.1` recorded in `.ruby-version`).
- Rails 8.1.4, Bundler 4.0.6.
- PostgreSQL client 16.x locally; a reachable PostgreSQL server is required for real database runs.

## Quick start

```bash
cp .env.example .env       # fill in local DB credentials; never commit .env
bin/rails db:prepare       # create/develop DB once a server is reachable
bin/rails server           # serve on http://localhost:3000
curl http://localhost:3000/api/v1/health
```

## Testing and linting

```bash
bundle exec rspec          # request, presenter, service, routing specs
bundle exec rubocop        # style and Rails cops
```

The suite runs without a reachable PostgreSQL server: schema maintenance is skipped with a note and the health endpoint exercises its real failure path (HTTP 503). Database connectivity is only reported as connected when a server is actually reachable.

## Documentation

- [Architecture](docs/architecture.md) — structure and approved hospital-isolation model.
- [Database design](docs/database-design.md) — configuration, authored migration and verification plan.
- [Security](docs/security.md) — implemented versus planned protections.
- [API versioning](docs/api-versioning.md) — `/api/v1` policy.
- [Development setup](docs/development-setup.md) — environment, database, and workflows.
- [Progress](progress.md) — current milestone state and owner decisions.
