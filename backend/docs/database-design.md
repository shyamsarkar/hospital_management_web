# Database design

## Engine and configuration

PostgreSQL is the only central backend datastore (SQLite is not used). `config/database.yml` is fully environment-driven:

| Variable | Purpose | Default |
|---|---|---|
| `HMS_API_DB_HOST` | Server host | `127.0.0.1` |
| `HMS_API_DB_PORT` | Server port | `5432` |
| `HMS_API_DB_USERNAME` | Login role | none |
| `HMS_API_DB_PASSWORD` | Login password | none |
| `HMS_API_DB_NAME` | Development/production database name | `hospital_management_api_(development|production)` |
| `HMS_API_TEST_DB_NAME` | Test database name | `hospital_management_api_test` |
| `DATABASE_URL` | Full connection URL (production preferred) | none |

Passwords are never hardcoded; `.env` (development/test, via dotenv-rails) and environment variables or `DATABASE_URL` (production) carry credentials. `.env*` files are gitignored except `.env.example`.

## Migration status

The initial approved migration is authored but has not run because no PostgreSQL server is reachable locally. It creates UUID-keyed `hospitals`, global `users`, hospital `roles`, and `hospital_memberships`, along with PostgreSQL RLS policies and transaction-context functions. There is still no real hospital, user, or clinical data, and the seeds file is an explicit no-op. Database-backed model and RLS specs remain pending until PostgreSQL is provisioned.

## Planned schema principles (pending approval)

- UUID primary keys for all shared entities.
- `hospitals` are the tenant and isolation boundary; there is no branch feature or separate `tenants` table. Facilities/departments will nest under hospitals when approved, and every hospital-scoped table carries `hospital_id` for Row-Level Security keying.
- `users` global; `hospital_memberships` join table holds `role_id` and scope columns so one user may belong to several hospitals.
- A database-level composite foreign key ensures a membership's role belongs to the same hospital.
- The application PostgreSQL role must not be a superuser and must not have `BYPASSRLS`.
- Money columns stored as integer paise (`*_paise`); no floating-point currency.
- Audit events append-only with actor, request id, and result; desktop-originated events arrive only through a verified ingestion contract.
- No PHI in this backend beyond what an approved contract explicitly stores.

## Health-check capability

`GET /api/v1/health` executes `SELECT 1` through the primary connection and reports connected/unavailable plus round-trip latency. Connection failures are logged server-side by exception class only; responses never include credentials or connection details.

## Local verification status

No PostgreSQL server was reachable during this milestone (nothing listens on 5432 on this machine), so successful connectivity was NOT tested. The request suite verifies the connected payload via stubs and the disconnected payload (HTTP 503) through the real failed-connection path.
