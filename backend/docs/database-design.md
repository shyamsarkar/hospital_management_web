# Database design

## Engine and configuration

PostgreSQL is the only central backend datastore (SQLite is not used). `config/database.yml` is fully environment-driven:

| Variable | Purpose | Default |
|---|---|---|
| `MH_API_DB_HOST` | Server host | `127.0.0.1` |
| `MH_API_DB_PORT` | Server port | `5432` |
| `MH_API_DB_USERNAME` | Login role | none |
| `MH_API_DB_PASSWORD` | Login password | none |
| `MH_API_DB_NAME` | Development/production database name | `manage_hospital_api_(development|production)` |
| `MH_API_TEST_DB_NAME` | Test database name | `manage_hospital_api_test` |
| `DATABASE_URL` | Full connection URL (production preferred) | none |

Passwords are never hardcoded; `.env` (development/test, via dotenv-rails) and environment variables or `DATABASE_URL` (production) carry credentials. `.env*` files are gitignored except `.env.example`.

## Migration status

This is a **pre-deployment fresh-start schema**: old `hms_`-initialized databases are intentionally unsupported, fresh database initialization is required, and no historical production data migration is provided. The initial migrations create hospitals, global users, hospital roles, memberships, auth sessions, audit events, facilities, and devices; enforce forced RLS and transaction-local `mh_*` context; protect global/system role fields; and restrict membership assignment writes to the platform-super-admin context. `audit_events` grants `mh_api` only `SELECT, INSERT`. The seeds file remains a no-op.

## Planned schema principles (pending approval)

- UUID primary keys for all shared entities.
- `hospitals` are the tenant and isolation boundary; there is no branch feature or separate `tenants` table. Facilities/departments will nest under hospitals when approved, and every hospital-scoped table carries `hospital_id` for Row-Level Security keying.
- `users` global; `hospital_memberships` join table holds `role_id` and scope columns so one user may belong to several hospitals.
- A database-level composite foreign key ensures a membership's role belongs to the same hospital.
- `mh_api` is the runtime role; it is a non-superuser, has `NOBYPASSRLS`, owns no application tables, and has only required table privileges. `mh_migrator` owns the local databases and performs DDL; it is also non-superuser and has `NOBYPASSRLS`.
- Money columns stored as integer paise (`*_paise`); no floating-point currency.
- Audit events are append-only: `mh_api` has only `SELECT, INSERT` privileges, and the `prevent_audit_event_mutation` trigger (`BEFORE UPDATE OR DELETE`, executed as `SECURITY INVOKER` by `mh_prevent_audit_event_mutation()`) rejects row modifications and deletions even for the table owner (`mh_migrator`). Note the standard PostgreSQL boundary: a table owner can still `TRUNCATE`, disable, or drop the trigger, and superusers bypass triggers and RLS. Desktop-originated events arrive only through a verified ingestion contract.
- No PHI in this backend beyond what an approved contract explicitly stores.

## Health-check capability

`GET /api/v1/health` executes `SELECT 1` through the primary connection and reports connected/unavailable plus round-trip latency. Connection failures are logged server-side by exception class only; responses never include credentials or connection details.

## Local verification status

Rails connected through localhost TCP to Docker PostgreSQL 16.11 as `mh_api`; all migrations are up, and all 26 RSpec examples pass with 0 failures. The RLS examples check `rolsuper=false`, `rolbypassrls=false`, forced RLS on the four identity tables, cross-hospital read/write denial, and the protected global/system/membership fields. The disconnected health path is also covered by the request specs. The original Docker data volume remains mounted; the existing `shyam` database was not changed.
