# Web portal security requirements

**Status:** Rails and portal foundations are implemented, but only the backend controls explicitly documented as implemented in `backend/docs/security.md` are deployed. The remaining requirements below are design targets and must not be read as claims that a capability is deployed.

## Security boundary and threat assumptions

The browser is an untrusted client. Users can alter UI state, route parameters, headers and requests; frontend validation and hidden controls are not security boundaries. The Rails API must authenticate and authorize every request, validate all input, enforce tenant/facility scope, and protect shared data. Assume networks can fail, requests can be replayed, sessions can expire, and a user may attempt cross-tenant access or invoke undocumented actions directly.

The portal is an administrative control plane and should receive only data required for its tasks. Clinical records remain in the offline-first desktop application. If any desktop-originated audit metadata is exposed to the portal, its schema must exclude clinical payloads and be reviewed for sensitive information.

## Authentication and session security

- **Planned:** Rails-managed browser session; the reference API design proposes Devise cookie sessions. No live implementation has been verified.
- Prefer `HttpOnly`, `Secure`, appropriately scoped `SameSite` cookies where supported by the approved deployment topology. JavaScript must never read or persist session tokens.
- Define session idle and absolute expiry, revocation on logout/password or membership changes, reauthentication for sensitive actions, MFA requirements, login throttling and account recovery in the backend contract.
- Load current identity and effective permissions from the backend. Clear in-memory protected state and query caches on logout, expiry, identity change or tenant context change.
- Do not put credentials, session identifiers or sensitive user information in URLs, browser storage, logs or analytics.

## CSRF and CORS

- Rails must select and document a CSRF defense appropriate to cookie-authenticated unsafe requests. The client must send the required token/header; `SameSite` alone is not assumed to be sufficient.
- Rails must allow only approved portal origins. Credentialed CORS must use explicit origins, never wildcard origin, and must be configured consistently with cookie domain, `SameSite` and CSRF behavior.
- Configure preflight methods/headers narrowly, including any approved tenant-context or CSRF header. Do not treat CORS as authorization.
- Production portal and API traffic must use HTTPS.

## Tenant isolation and authorization

- Rails derives access from authenticated identity, active membership, facility scope and backend policy. `X-Tenant-Id` is a validated context hint only; never authority.
- Backend authorization is required for every read and mutation, including platform routes. UI permission gates mirror current-user data for usability only.
- Enforce tenant isolation in API queries and persistence (including PostgreSQL row-level security where adopted by backend architecture). Fail closed when tenant context is missing or invalid.
- Cross-tenant identifiers must not disclose whether protected resources exist; backend defines and consistently applies 403/404 behavior.
- Audit privileged operations, role/permission changes, device registration/revocation and administrative access according to backend retention policy.

## Sensitive data, storage and logging

- Do not store PHI, credentials, session tokens or sensitive API responses in `localStorage`, `sessionStorage`, URLs/query strings, console logs or analytics/error-reporting payloads.
- Do not log request/response bodies by default. Redact credentials, activation codes, tokens, sensitive profile data, clinical payloads and any backend-defined confidential fields.
- Use synthetic non-PHI data in tests. Review desktop audit metadata before portal exposure; do not expose clinical record contents through an audit viewer.
- Keep browser state minimal and short-lived. Theme preference may be persisted only as a non-sensitive preference using the approved approach.

## Input validation, errors and network behavior

- Validate input in the UI for usability and independently on Rails for security. Use allowlisted fields and server-defined constraints; do not trust client-supplied tenant, role, permission or ownership values.
- Use the documented error envelope only after contract approval. Map 401 to session recovery, 403 to access denied, 404 to unavailable/not found, 422 to safe validation feedback, 429 to server retry guidance, and network/5xx to retryable service feedback.
- Do not expose stack traces, SQL details, internal hostnames, secrets or sensitive record contents in errors. Preserve request IDs for support without logging payloads.
- Do not automatically retry non-idempotent mutations unless an approved idempotency contract exists. Show whether consequential operations were confirmed by the server.

## Security headers and deployment

Production hosting should provide HTTPS, HSTS, a restrictive Content Security Policy aligned with approved scripts/styles/API origins, `frame-ancestors` protection, MIME sniffing protection, and suitable referrer/permissions policies. Exact headers must be validated against MUI, font and hosting requirements. Keep secrets out of frontend build-time configuration; API origin is configuration, not a secret. Source maps and monitoring must not expose sensitive data.

## Verification and ownership

**Backend-owned:** authentication/session enforcement, CSRF, CORS, RBAC, tenant isolation/RLS, rate limits, validation, audit persistence, secure headers and authorization tests.

**Frontend-owned:** no token storage, no PHI in URLs/logs/telemetry, safe rendering and error mapping, permission-aware UX, cache invalidation and accessible security feedback.

Before API integration, the approved OpenAPI contract and test environment must define the backend controls and permit verification of denied access, cross-tenant access, expired/revoked sessions, invalid input and rate limiting. Frontend tests cannot establish backend security. No security control in this document is currently claimed as implemented.
