# Authorization

## Implemented B2 foundation

`GET /auth/me` returns the server-derived identity, active memberships, selected hospital and effective permission codes. Authorization is evaluated by membership role plus server context. Unknown permission codes are rejected during role validation and are always denied by the authorizer. UI checks are only presentation.

The catalog is intentionally limited to control-plane and future-domain permission codes; no clinical CRUD endpoint is implemented.

Rails is the authorization authority. The portal may use permission values returned by `GET /auth/me` to hide or disable navigation/actions, but must not treat that UX as a security control. Every API request is independently authorized by Rails.

## Authorization layers

- Authentication establishes the server session and user identity.
- Membership establishes tenant relationship and any facility scope.
- Backend RBAC permission establishes allowed operation.
- Tenant isolation and resource lookup prevent cross-tenant disclosure.
- Platform super-admin routes use a separate, elevated policy and audit trail; sensitive actions may require MFA.

Exact permission codes and their role grants are unresolved until backend contract review. Do not invent codes such as `patients.read`; clinical permission gates are out of scope for this portal. `GET /auth/me` is expected to provide the effective permissions and memberships, but the schema is not available yet.

## UI behavior

Build route/action guards from the current server-provided permission set. Handle 403 even when UI shows an action. On user, role, membership or tenant context change, invalidate protected cached data. Avoid rendering stale permissions after session expiry. Never accept tenant identity or role claims from editable UI state as authority.

## Verification requirements

Backend contract and test environment must verify that unauthorized actions fail, cross-tenant IDs do not disclose records, platform routes reject tenant admins, and revoked/expired sessions cease to authorize requests. Frontend tests cover visible navigation and error states but cannot establish backend security.
