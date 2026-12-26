# Server and LAN setup

## Verified host state

Verified on 2026-12-25:

- OS: Ubuntu 24.04.5 LTS.
- Active interface: `enp3s0` (wired); LAN address `10.42.0.44/24`, gateway `10.42.0.1`.
- NetworkManager reports IPv4 method `auto` (DHCP). The address is not guaranteed to remain stable; request a DHCP reservation from the network administrator or update the local allowlist if it changes.
- Ruby 4.0.1, Rails 8.1.4.1, PostgreSQL client 16.16, Docker PostgreSQL server 16.11.
- The existing Docker container `psql` (`postgres:16.11`) is running. It uses the original named volume `pgdata`; its published port is `127.0.0.1:5432` only. The existing `shyam` database and other databases were left untouched.
- The host PostgreSQL 16.16 server package and its local cluster, installed during setup, were removed after Docker was configured. The PostgreSQL client remains installed.
- Before container recreation, the existing volume was backed up to `/tmp/psql-pgdata-before-loopback-recreate-20261225.tar.gz` (mode `0600`). The volume itself was not removed.
- UFW is inactive and no UFW rule was added; IPv4/IPv6 INPUT policies are `ACCEPT`. Docker-managed forwarding/NAT chains exist. Firewalld is not installed.
- Development Puma was verified listening on `0.0.0.0:3000`; a request from this host to `10.42.0.44` returned HTTP 200 with database status `connected`. A separate laptop-to-server request has not been tested.

The separate path `/home/shyam/Projects/hospital_management_api` does not exist on this host. The Rails application is consolidated at `backend/` in this repository. No desktop repository was accessed.

## Roles and RLS verification

The Docker development and test databases are owned by `mh_migrator`; the Rails process uses the separate `mh_api` role. Both roles have `NOSUPERUSER` and `NOBYPASSRLS`. The runtime role owns neither database nor application tables. Its database grants are included in migrations and appended to `db/structure.sql` after Rails schema dumps. The Docker login `shyam` is a PostgreSQL superuser and must not be used by Rails.

The three migrations are applied to the Docker development and test databases. RSpec runs as `mh_api` and verifies:

- The application role is not a superuser and cannot bypass RLS.
- RLS is both enabled and forced on hospitals, users, roles, and memberships.
- Cross-hospital reads and attempted writes are denied.
- Hospital contexts cannot elevate `global_role`, mutate system-role fields, or create/update/delete memberships.

These are database-level checks using server-provided transaction context. Authentication and endpoint-level RBAC are not implemented; do not treat a client-provided hospital header as authority.

## Local startup

The ignored `backend/.env` on the verified host already contains locally generated MH role credentials and has mode `0600`; never copy those values into source control or documentation. It points Rails at `127.0.0.1:5432`, which is currently the Docker container. On a fresh host, provision the roles and databases with a trusted PostgreSQL administrator, then populate `.env` from `.env.example` using a secure method. Do not overwrite an existing `.env`.

Start the existing Docker container when needed:

```bash
docker start psql
docker exec -e PGPASSWORD=shyam psql pg_isready -U shyam -d shyam
```

Connect interactively to the existing `shyam` database:

```bash
psql -h 127.0.0.1 -p 5432 -U shyam -d shyam
```

Enter the password at the prompt. Do not use the `shyam` superuser for Rails.

For a fresh, empty PostgreSQL instance only, provision separate roles and databases as a PostgreSQL administrator. Check first that these role/database names do not already exist. At the `psql` prompt:

```sql
CREATE ROLE mh_migrator LOGIN NOSUPERUSER NOCREATEDB NOCREATEROLE NOINHERIT NOBYPASSRLS;
\password mh_migrator
CREATE ROLE mh_api LOGIN NOSUPERUSER NOCREATEDB NOCREATEROLE NOINHERIT NOBYPASSRLS;
\password mh_api
CREATE DATABASE manage_hospital_api_development OWNER mh_migrator;
CREATE DATABASE manage_hospital_api_test OWNER mh_migrator;
```

`\password` prompts securely; do not put real passwords in SQL files or command arguments. Store each password only in the ignored local `.env` with file mode `0600`. The migration tasks and schema dump hook grant the runtime role its required access. Never run these creation commands over existing databases.

This is a **pre-deployment fresh-start schema**: old `hms_`-initialized databases are intentionally unsupported, fresh database initialization is required, and no historical production migration is provided. See [development-setup.md](development-setup.md) for the exact grant commands (`CREATE` on `public` for `mh_migrator` so trusted `pgcrypto` installs cleanly during `bin/rails db:prepare`).

For development, configure:

```dotenv
MH_API_BIND=0.0.0.0
MH_API_ALLOWED_HOSTS=10.42.0.44
```

The address belongs only in local configuration, not source code. Start the server:

```bash
cd backend
docker start psql
bin/rails server
```

Verify on the server:

```bash
pg_isready -h 127.0.0.1 -p 5432
psql -h 127.0.0.1 -p 5432 -U shyam -d shyam
bin/rails db:migrate:status
curl --fail http://127.0.0.1:3000/api/v1/health
curl --fail http://10.42.0.44:3000/api/v1/health
ss -ltn '( sport = :3000 or sport = :5432 )'
```

The network client should test `http://10.42.0.44:3000/api/v1/health` from the hospital LAN. A health response proves reachability and database connectivity only; it is not an authenticated application session.

## Synthetic LAN integration profile

This development-only profile was prepared for a desktop D3.3 synthetic LAN test:

- LAN IPv4: `10.42.0.44`
- API port: `3000`
- Base URL: `http://10.42.0.44:3000`
- Synthetic hospital: `LAN Integration Test Hospital`
- Synthetic email: `lan-test@example.test`
- Synthetic temporary password: `LAN-Synthetic-2026!`
- `client_type`: `desktop`

Start the API explicitly on the LAN interface:

```bash
cd backend
MH_API_BIND=0.0.0.0 MH_API_ALLOWED_HOSTS=10.42.0.44 bin/rails server -b 0.0.0.0 -p 3000
```

Stop the running process with its exact verified Puma PID:

```bash
kill 242123
```

The password is synthetic and must not be reused outside this isolated development test. HTTP is permitted only for synthetic LAN testing; production must use HTTPS. PostgreSQL remains on `127.0.0.1:5432` and must not be published to the LAN.

## Firewall and port policy

UFW is currently inactive. If the host firewall is enabled for a temporary LAN smoke test, restrict the rule to the hospital subnet:

```bash
sudo ufw allow from 10.42.0.0/24 to any port 3000 proto tcp
```

Do not add a rule for TCP 5432. The database must remain loopback-only. Do not enable a host firewall without checking existing remote-access and host-administration needs.

## Portal URL and CORS

The web client already reads its API base URL from `VITE_API_BASE_URL`; no endpoint or authentication contract is invented here. A future LAN-only portal smoke test can set `VITE_API_BASE_URL` in the ignored `frontend/.env.local`, but cross-origin requests also require an explicitly approved exact origin in `MH_API_ALLOWED_ORIGINS`. CORS is currently disabled by default, and the portal is not connected to a live feature API.

## Credentials and production transport

Production bearer authentication must be exposed only through HTTPS. Development HTTP on the isolated hospital LAN is a synthetic-testing mode only and must not carry real credentials or real sessions. A reverse proxy should terminate TLS and forward the original request scheme to Rails; Rails should not trust an arbitrary `X-Forwarded-Proto` value. Configure the proxy to set approved forwarded headers and an explicit trusted proxy list before enabling HTTPS. The host address and certificates must remain environment-specific and must not be hardcoded into the application.

Rack::Attack counters use `Rails.cache`. The current production configuration is an in-process memory cache, so counters are not shared by Puma workers, separate application processes, or multiple cloud application instances. A shared cache must be configured before enabling multi-instance production login throttling.

- `backend/config/credentials.yml.enc` is tracked and decrypts with the local ignored `config/master.key`; the decrypted credential contains a `secret_key_base`. The master key is not tracked and has no Git history entry. Do not rotate it without preserving recovery access to the encrypted file.
- For production, inject `SECRET_KEY_BASE` through the deployment secret manager. If the deployment needs Rails encrypted credentials, inject `RAILS_MASTER_KEY` through the same secret channel. Never store either value in source control, `.env.example`, frontend variables, or documentation.
- Production Puma defaults to loopback unless `MH_API_BIND` is explicitly set. Production Rails forces SSL. Do not expose production over plain HTTP.
- Before real patient data is used, deploy behind a correctly configured HTTPS endpoint with certificate validation, secure cookie/session/CSRF policy, approved CORS origins, backups, and owner-approved authentication/authorization. This development server is for synthetic/no-PHI LAN checks only.

## Versions and migration commands

On the verified host (the PostgreSQL client is 16.16; the Docker server is 16.11):

```bash
cd backend
bundle exec rails --version
psql --version
pg_isready -h 127.0.0.1 -p 5432

set -a
. ./.env
set +a
MH_API_DB_USERNAME="$MH_API_MIGRATION_DB_USERNAME" \
MH_API_DB_PASSWORD="$MH_API_MIGRATION_DB_PASSWORD" \
  RAILS_ENV=development bin/rails db:migrate
MH_API_DB_USERNAME="$MH_API_MIGRATION_DB_USERNAME" \
MH_API_DB_PASSWORD="$MH_API_MIGRATION_DB_PASSWORD" \
  RAILS_ENV=test bin/rails db:migrate
bundle exec rspec
bundle exec rubocop
```

RSpec checks for pending migrations but does not automatically purge or reload the test database.
