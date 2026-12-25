# Security

## Implemented now

- **Minimal framework surface**: API-only Rails with Action Mailer, Action Cable, Active Storage, Action Mailbox, and Action Text railties removed, shrinking the attack surface.
- **Centralized error envelopes**: every failure returns `{"error":{"code","message","request_id"}}` without stack traces, environment details, or connection information; unexpected exceptions are logged server-side with the request id only.
- **CORS allowlist**: `rack-cors` middleware is installed only when `HMS_API_ALLOWED_ORIGINS` names exact approved portal origins, with credentialed access limited to `/api/*`. Empty variable ⇒ middleware absent ⇒ no cross-origin access.
- **Credential hygiene**: database credentials come exclusively from environment variables or `DATABASE_URL`; `.env*` files are gitignored except `.env.example`, which contains placeholders only. The tracked `credentials.yml.enc` decrypts to a `secret_key_base`; its local master key is ignored, untracked, and absent from Git history. Do not rotate it without a recovery plan. Production must receive `SECRET_KEY_BASE` (and `RAILS_MASTER_KEY` only when encrypted credentials are used) from a secret manager/environment injection.
- **No seeded accounts**: `db/seeds.rb` is an explicit no-op; no default administrator exists and none may be created.
- **Transport security**: production forces SSL with HSTS-style secure cookies and exempts only the health endpoints from the HTTP-to-HTTPS redirect.
- **No fake authentication**: no login route, session, or token exists; the health endpoint is deliberately the only public API route.
- **Hospital-isolation foundation (verified locally)**: forced PostgreSQL RLS is enabled for hospitals, users, roles, and memberships. The `hms_api` role is a non-superuser with `NOBYPASSRLS`; database-backed tests as that role verify cross-hospital denial and protected global/system/membership fields. This is not end-to-end authorization: `Tenancy::HospitalContext` trusts Rails to set its transaction-local context, while authentication and endpoint-level RBAC remain unimplemented.

## Planned, requiring owner approval before implementation

1. **Cookie-based browser authentication**: server-managed `httpOnly` session cookies for the admin portal, with explicit session expiry, renewal, and revocation semantics. Middleware for sessions/CSRF must be re-enabled deliberately in `ApplicationController` when this lands.
2. **CSRF**: exact header name and token provisioning flow must be defined with the auth contract before any unsafe browser mutation is exposed.
3. **Authorization**: server-enforced permission checks per route/action. Platform super-admin and hospital administrator permission sets must be defined separately; hiding UI elements is never authorization.
4. **Authorization activation**: controllers must derive and verify a hospital context from a server session and effective membership before using RLS. The global super-admin path must verify the user's global role before setting its context. Database-backed cross-hospital request specs are required before isolation is claimed.
5. **Audit logging**: append-only control-plane event log with actor, request id, result, and retention policy; ingestion rules for desktop-originated events require a verified contract covering redaction and PHI boundaries.
6. **Rate limiting**: Rack-level throttling strategy (per-IP and per-session budgets) to be chosen with the deployment topology.
7. **Device authentication**: separate signed device identity for the desktop sync transport; browsers must never impersonate devices.

## Explicit non-goals for this milestone

No authentication, endpoint-level RBAC, hospital/user CRUD, clinical modules, or sync transport exists. Database-level tenant isolation is verified only for the current schema/policies; do not imply authenticated user-level authorization is implemented.
