# Development setup

## Prerequisites

- Ruby 4.0.1 (`.ruby-version`) and Bundler 4.0.6.
- PostgreSQL 16.x server and client.
- Bundled gems (Rails 8.1.4.1, `pg`, Puma, RSpec, RuboCop, dotenv-rails).

## Environment and database roles

Never replace an existing `.env`. For a new local checkout, copy `.env.example`, set permissions to `0600`, and fill in the runtime and migration-role credentials using a secure local method. Do not commit `.env`.

- `hms_api` is the Rails runtime role: `NOSUPERUSER`, `NOBYPASSRLS`, no database ownership, only required DML on domain tables and read access to Rails metadata.
- `hms_migrator` owns the development/test databases and runs schema migrations. It is also a non-superuser and has `NOBYPASSRLS`.
- Production secrets belong in a secret manager or injected environment variables. Do not use frontend `VITE_*` variables for secrets.

See [server/network setup](server-network-setup.md) for role provisioning, secure migration commands, host-specific network details, and transport requirements.

## Database workflow

The migration credentials are kept separate from the runtime credentials. Run schema changes explicitly as `hms_migrator`:

```bash
set -a
. ./.env
set +a
HMS_API_DB_USERNAME="$HMS_API_MIGRATION_DB_USERNAME" \
HMS_API_DB_PASSWORD="$HMS_API_MIGRATION_DB_PASSWORD" \
  RAILS_ENV=development bin/rails db:migrate
HMS_API_DB_USERNAME="$HMS_API_MIGRATION_DB_USERNAME" \
HMS_API_DB_PASSWORD="$HMS_API_MIGRATION_DB_PASSWORD" \
  RAILS_ENV=test bin/rails db:migrate
```

Do not run schema-changing or purge tasks with the runtime role. RSpec only checks migration status; it never creates, purges, or reloads databases automatically.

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

The RSpec suite can run without PostgreSQL; database-backed examples are marked pending in that case. When PostgreSQL is available, all database-backed tests run through `hms_api` and assert its role attributes and enforced RLS behavior.

## Repository boundaries

- `../frontend` — React admin portal inside this monorepo; its API base URL is configurable with `VITE_API_BASE_URL`.
- The separate desktop application remains the clinical system of record; no transport is wired yet.
