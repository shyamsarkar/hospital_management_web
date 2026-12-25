# Security

## Implemented now

- **Minimal framework surface**: API-only Rails with Action Mailer, Action Cable, Active Storage, Action Mailbox, and Action Text railties removed, shrinking the attack surface.
- **Centralized error envelopes**: every failure returns `{"error":{"code","message","request_id"}}` without stack traces, environment details, or connection information; unexpected exceptions are logged server-side with the request id only.
- **CORS allowlist**: `rack-cors` middleware is installed only when `HMS_API_ALLOWED_ORIGINS` names exact approved portal origins, with credentialed access limited to `/api/*`. Empty variable ⇒ middleware absent ⇒ no cross-origin access.
- **Credential hygiene**: database credentials come exclusively from environment variables or `DATABASE_URL`; `.env*` files are gitignored except `.env.example`, which contains placeholders only.
- **No seeded accounts**: `db/seeds.rb` is an explicit no-op; no default administrator exists and none may be created.
- **Transport security**: production forces SSL with HSTS-style secure cookies and exempts only the health endpoints from the HTTP-to-HTTPS redirect.
- **No fake authentication**: no login route, session, or token exists; the health endpoint is deliberately the only public API route.
- **Hospital-isolation migration (not database-verified)**: the authored migration uses forced PostgreSQL Row-Level Security for hospitals, users, hospital roles and memberships. `Tenancy::HospitalContext` sets transaction-local, server-derived hospital/user/super-admin settings; the browser never supplies them. This cannot be claimed as enforced until the migration runs and cross-hospital tests pass against PostgreSQL.

## Planned, requiring owner approval before implementation

1. **Cookie-based browser authentication**: server-managed `httpOnly` session cookies for the admin portal, with explicit session expiry, renewal, and revocation semantics. Middleware for sessions/CSRF must be re-enabled deliberately in `ApplicationController` when this lands.
2. **CSRF**: exact header name and token provisioning flow must be defined with the auth contract before any unsafe browser mutation is exposed.
3. **Authorization**: server-enforced permission checks per route/action. Platform super-admin and hospital administrator permission sets must be defined separately; hiding UI elements is never authorization.
4. **Authorization activation**: controllers must derive and verify a hospital context from a server session and effective membership before using RLS. The global super-admin path must verify the user's global role before setting its context. Database-backed cross-hospital request specs are required before isolation is claimed.
5. **Audit logging**: append-only control-plane event log with actor, request id, result, and retention policy; ingestion rules for desktop-originated events require a verified contract covering redaction and PHI boundaries.
6. **Rate limiting**: Rack-level throttling strategy (per-IP and per-session budgets) to be chosen with the deployment topology.
7. **Device authentication**: separate signed device identity for the desktop sync transport; browsers must never impersonate devices.

## Explicit non-goals for this milestone

No authentication, RBAC, verified hospital-isolation enforcement, hospital/user CRUD, clinical modules, or sync transport exists. Any documentation elsewhere that implies otherwise is describing planned architecture, not implemented behavior.
