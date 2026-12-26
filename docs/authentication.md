# Authentication and session management

## Implemented B2 model

The Rails control plane uses opaque, server-stored sessions for both clients:

- Web: an `HttpOnly`, `SameSite=Strict` `mh_session` cookie holds an opaque random token. JavaScript never receives or stores the token. Production cookies add `Secure`.
- Desktop: the login response provides `session_token`; the desktop stores it only in its approved OS/application secure storage and sends `Authorization: Bearer <token>`.
- The database stores only SHA-256 token digests, never raw tokens.
- Passwords use BCrypt password digests.
- Sessions have 12-hour absolute expiry and are revoked immediately on logout. The session record also carries idle-use metadata; future idle-time enforcement may be enabled without changing the API.
- Sessions are invalid after 30 minutes without authenticated activity. Active authenticated activity refreshes `last_used_at`; activity does not extend absolute 12-hour expiry.
- `GET /api/v1/auth/csrf` returns a browser CSRF token. Web cookie login/logout send `X-CSRF-Token`; bearer desktop requests do not use CSRF.
- CORS remains disabled unless `MH_API_ALLOWED_ORIGINS` contains exact approved origins. Credentialed requests require explicit origins.
- Login and logout successes/failures are recorded as audit events with source, result and IP metadata. Passwords and raw tokens are redacted/not included.
- `POST /api/v1/auth/switch_hospital` atomically updates the active session's `hospital_id` without issuing a new token or extending expiry, records `auth.hospital_switched` once per real transition (idempotent no-op otherwise), and returns `CurrentIdentity` (global Super Admin scope returns `hospital: null`, `permissions: []`, and `global_permissions` populated separately).
- `GET /api/v1/hospitals` returns only active hospitals with active memberships for ordinary users, or the full directory (with `selectable: false` for inactive hospitals) for global Super Admin. Frontend login, hospital switcher, and query-cache invalidation remain pending.

## Planned model

The portal uses Rails-managed cookie sessions. The API reference proposes Devise sessions and login/logout/current-user endpoints. Browser JavaScript must never store access or refresh tokens. The backend is responsible for credential verification, cookie issuance, session expiry, revocation and CSRF protection.

## Required flows

1. Login submits credentials to the documented login endpoint; show generic credential errors and field validation returned by the server.
2. Load current-user identity, memberships and permissions from `/auth/me` before rendering protected routes.
3. If a user has multiple valid memberships, allow context selection only after backend-supported membership validation. Tenant id is a hint, not authority.
4. Logout calls the server and clears client memory/query cache even if the network fails; show whether server logout could be confirmed.
5. On session expiry/401, clear protected state and route to login with a non-sensitive return path if approved.
6. MFA, password reset/change and session renewal are shown only once exact backend flows are documented. The API reference lists candidate MFA/password routes but does not specify all details.

## Roles

Tenant administrators and platform super administrators sign in through the same browser session unless backend specifies otherwise. Elevated platform operations may require MFA. Permission-based navigation is described in [authorization](authorization.md).

## Session security dependencies

Backend must define `httpOnly`, `Secure`, `SameSite`, cookie domain/path, session idle and absolute lifetimes, CSRF mechanism, CORS allowlist, MFA policy, lockout/rate limits, session revocation and reauthentication rules. Never place credentials, PHI, or sensitive identity details in URLs, storage, logs or telemetry. The security reference in the desktop repo recommends secure cookie sessions and CSRF; it is a design target requiring Rails implementation confirmation.
