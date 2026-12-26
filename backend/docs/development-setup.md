# Development setup

## Prerequisites

- Ruby 4.0.1 (`.ruby-version`) and Bundler 4.0.6.
- PostgreSQL 16.x server and client.
- Bundled gems (Rails 8.1.4.1, `pg`, Puma, RSpec, RuboCop, dotenv-rails).

## Environment and database roles

Never replace an existing `.env`. For a new local checkout, copy `.env.example`, set permissions to `0600`, and fill in the runtime and migration-role credentials using a secure local method. Do not commit `.env`.

- `mh_api` is the Rails runtime role: `NOSUPERUSER`, `NOBYPASSRLS`, no database ownership, only required DML on domain tables and read access to Rails metadata.
- `mh_migrator` owns the development/test databases and runs schema migrations. It is also a non-superuser and has `NOBYPASSRLS`.
- Production secrets belong in a secret manager or injected environment variables. Do not use frontend `VITE_*` variables for secrets.

See [server/network setup](server-network-setup.md) for role provisioning, secure migration commands, host-specific network details, and transport requirements.

## Database workflow

The migration credentials are kept separate from the runtime credentials. Run schema changes explicitly as `mh_migrator`:

```bash
set -a
. ./.env
set +a
MH_API_DB_USERNAME="$MH_API_MIGRATION_DB_USERNAME" \
MH_API_DB_PASSWORD="$MH_API_MIGRATION_DB_PASSWORD" \
  RAILS_ENV=development bin/rails db:migrate
MH_API_DB_USERNAME="$MH_API_MIGRATION_DB_USERNAME" \
MH_API_DB_PASSWORD="$MH_API_MIGRATION_DB_PASSWORD" \
  RAILS_ENV=test bin/rails db:migrate
```

Do not run schema-changing or purge tasks with the runtime role. RSpec only checks migration status; it never creates, purges, or reloads databases automatically.

## Fresh-start schema policy

This is a **pre-deployment fresh-start schema**:

- Old `hms_`-initialized databases are intentionally unsupported.
- Fresh database initialization is required for all environments (`manage_hospital_api_development`, `manage_hospital_api_test`, `manage_hospital_api_production`).
- No historical production data migration or `hms_` → `mh_` compatibility migration is provided.
- All roles (`mh_migrator`, `mh_api`), RLS functions (`mh_*`), environment variables (`MH_API_*`), cookies (`mh_session`, `mh_csrf`, `_mh_internal`), and the Rails module (`ManageHospitalApi`) use the final naming directly.

To provision a fresh local cluster as a PostgreSQL administrator (do **not** run over existing databases you intend to keep):

```sql
CREATE ROLE mh_migrator LOGIN NOSUPERUSER NOCREATEDB NOCREATEROLE NOINHERIT NOBYPASSRLS;
\password mh_migrator
CREATE ROLE mh_api LOGIN NOSUPERUSER NOCREATEDB NOCREATEROLE NOINHERIT NOBYPASSRLS;
\password mh_api
CREATE DATABASE manage_hospital_api_development OWNER mh_migrator;
CREATE DATABASE manage_hospital_api_test OWNER mh_migrator;
GRANT CONNECT ON DATABASE manage_hospital_api_development TO mh_api;
GRANT CONNECT ON DATABASE manage_hospital_api_test TO mh_api;
\connect manage_hospital_api_development
GRANT USAGE, CREATE ON SCHEMA public TO mh_migrator;
GRANT USAGE ON SCHEMA public TO mh_api;
\connect manage_hospital_api_test
GRANT USAGE, CREATE ON SCHEMA public TO mh_migrator;
GRANT USAGE ON SCHEMA public TO mh_api;
```

Then initialize schema as `mh_migrator` using `bin/rails db:prepare` (which loads `backend/db/structure.sql` and installs the trusted `pgcrypto` extension as `mh_migrator`, avoiding ownership conflicts on `COMMENT ON EXTENSION pgcrypto`).

Runtime grants enforced in both migration `20261225003000` and `backend/lib/tasks/application_role_acl.rake` / `backend/db/structure.sql`:

- `hospitals`, `users`, `roles`, `hospital_memberships`: `SELECT, INSERT, UPDATE, DELETE`
- `auth_sessions`: `SELECT, INSERT, UPDATE, DELETE`
- `audit_events`: `SELECT, INSERT` (append-only for `mh_api`; no `UPDATE` or `DELETE`)
- `facilities`, `devices`: `SELECT, INSERT, UPDATE`
- `ar_internal_metadata`, `schema_migrations`: `SELECT`

## Running and checking the API

```bash
bin/rails server
curl -i http://127.0.0.1:3000/api/v1/health
```

`database.status: "connected"` with HTTP 200 proves Rails can connect to PostgreSQL. LAN binding and firewall guidance are in [server/network setup](server-network-setup.md).

## Quality commands

```bash
bundle exec rspec
bundle exec rubocop
```

The RSpec suite can run without PostgreSQL; database-backed examples are marked pending in that case. When PostgreSQL is available, all database-backed tests run through `mh_api` and assert its role attributes and enforced RLS behavior.

## Repository boundaries

- `../frontend` — React admin portal inside this monorepo; its API base URL is configurable with `VITE_API_BASE_URL`.
- The separate desktop application remains the clinical system of record; no transport is wired yet.
