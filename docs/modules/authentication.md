# Module: Authentication

**Purpose:** Establish and end a secure Rails browser session and load current identity/context.

**Allowed roles:** Any provisioned portal user; MFA requirements for tenant/platform administrators are backend policy and must be confirmed.

**Screens:** Login; MFA challenge if contracted; session-expired/access-denied feedback; logout action. Password reset/change only after backend flow is specified.

**API dependency:** Proposed `POST /api/v1/auth/login`, `DELETE /api/v1/auth/logout`, `GET /api/v1/auth/me`; reference also lists MFA/password routes. Not verified or implemented. See [authentication design](../authentication.md).

**Expected data:** Server session cookie; current user identity, memberships, effective permissions and any MFA/session metadata defined by OpenAPI. No token storage in JS.

**Validation:** Required credential fields and backend-defined limits; do not encode unconfirmed password policy in UI. Display server field errors without echoing secrets.

**Errors:** Invalid credentials, 401/expired session, MFA required/invalid, 403, throttling, network failure and server failure. Avoid revealing account existence unless backend policy permits.

**Acceptance:** Login establishes a cookie session; current user loads before protected content; logout clears protected client state; expiry routes to login; no tokens or sensitive fields enter storage, URLs or logs; keyboard accessible.

**Current implementation status (2026-12-23):** Not started at the integration level. A disabled login scaffold states that no fake sign-in exists (fields and submit are disabled), `ProtectedRoute` renders an explicit foundation notice instead of enforcing sessions, and tests assert that login flows write nothing to browser storage. Real login/logout/current-user/session-expiry handling awaits the approved Rails contract (Phase 3).
