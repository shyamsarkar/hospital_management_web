# Authentication and session management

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
