# Hospital Management System API (Rails)

Central control-plane backend for the Hospital Management System. This directory (`backend/`) inside the `hospital_management_web` monorepo contains the Rails 8.1 API-only application with PostgreSQL that will serve the React admin portal (`../frontend`) and, in later milestones, synchronize with the offline-first Tauri desktop application. Clinical workflows stay in the desktop application; this backend owns shared identity, tenant, control-plane, and audit data.

## Status

Backend foundation and D4.1.1 facility/device registration milestone. Implemented and locally verified:

- Rails 8.1.4.1 API-only application skeleton with a minimal framework set.
- `/api/v1` versioned routing namespace with a version response header.
- `GET /api/v1/health` reporting API status, application name, API version, and PostgreSQL connectivity status (HTTP 200 when connected, HTTP 503 when the database is unreachable).
- Centralized JSON error envelopes (`error.code`, `error.message`, `error.request_id`) for unmatched API routes, record-not-found, parameter-missing, and unexpected failures.
- Environment-variable-driven PostgreSQL configuration for development, test, and production.
- CORS middleware installed only when `HMS_API_ALLOWED_ORIGINS` lists approved portal origins.
- Existing Docker PostgreSQL `postgres:16.11` container (`psql`) is running with its host port published on `127.0.0.1:5432` only and its original persistent `pgdata` volume.
- Dedicated HMS development/test databases exist in that Docker cluster and are migrated; the pre-existing `shyam` database was left untouched.
- The accidentally installed host PostgreSQL 16 server package and its local cluster were removed after switching to Docker.
- Dedicated `hms_api` runtime and `hms_migrator` schema roles, both non-superuser and `NOBYPASSRLS`.
- Authentication sessions and fail-closed hospital permission checks; facility/device registration, activation, revocation, epoch validation and audit events.
- Forced PostgreSQL RLS and database-backed cross-hospital/privileged-field tests run as non-owner `hms_api`; all 52 RSpec examples pass.
- D4.1.1 facility/device schema is applied in development and test. Device/facility runtime grants omit DELETE; schema changes use `hms_migrator`.
- Development Puma binding is configurable and has been verified over LAN; production defaults to loopback and forces SSL.
- RuboCop passes with no offenses.
- The accidentally installed host PostgreSQL 16 server package and its local cluster were removed after switching to Docker; the PostgreSQL 16.16 client tools remain.

Not implemented: broader hospital/user/facility administration, patient/provider/appointment projections, synchronization upload/pull transport, generated OpenAPI types, and production deployment. D4.1.1 does not add `synchronization.upload` or authorize clinical synchronization.

## Requirements

- Ruby 4.0 (`ruby-4.0.1` recorded in `.ruby-version`).
- Rails 8.1.4, Bundler 4.0.6.
- PostgreSQL 16.x client and a reachable PostgreSQL 16 server (Docker is used on the verified host).

## Quick start

```bash
cp .env.example .env       # only for a fresh local setup; never commit .env
chmod 600 .env
bin/rails server           # use the role and LAN settings documented below
curl http://127.0.0.1:3000/api/v1/health
```

For role provisioning, safe migration commands, LAN firewall guidance, credentials handling, and HTTPS requirements, see [server/network setup](docs/server-network-setup.md). The verified host address can change because its active network profile uses DHCP.

## Testing and linting

```bash
bundle exec rspec          # all 52 examples, including PostgreSQL-backed RLS tests
bundle exec rubocop        # style and Rails cops
```

RSpec checks for pending migrations but does not automatically load or purge the test database. Run migrations with the migration role first. Without PostgreSQL, database-backed examples are skipped and the health endpoint exercises its connection-failure path (HTTP 503).

## Documentation

- [Architecture](docs/architecture.md) — structure and approved hospital-isolation model.
- [Database design](docs/database-design.md) — configuration, roles, RLS, and verification.
- [Security](docs/security.md) — implemented versus planned protections and credentials findings.
- [API versioning](docs/api-versioning.md) — `/api/v1` policy.
- [Development setup](docs/development-setup.md) — environment, database, and workflows.
- [Server/network setup](docs/server-network-setup.md) — verified host state and LAN testing instructions.
- [Progress](progress.md) — current milestone state and owner decisions.
