# Multi-hospital tenancy

## Model

The Rails control plane owns tenant and membership relationships. The exact meaning of “hospital” versus “tenant” must be confirmed: the reference contract uses `tenant` and separately models facilities/departments. Portal labels may use hospital terminology, but UI names must map to backend concepts without silently assuming one tenant equals one physical hospital.

An authenticated user may have zero, one or multiple memberships. The server determines allowed tenant/facility scope. The browser may present a selected tenant context and send `X-Tenant-Id` as a validated hint; it must never authorize from that value or accept arbitrary tenant IDs as proof of access.

## Required behavior

- Fetch accessible memberships from current-user data; show an explicit selector only when needed.
- Clear/invalidate tenant-scoped cached data on context switch or membership change.
- Scope links and resource identifiers to the active context without exposing sensitive data in query strings.
- Treat cross-tenant resources according to backend 403/404 policy and avoid existence leaks.
- Platform administration remains a distinct permissioned area; it is not a tenant-picker bypass.

## Backend dependency

The reference `api-design.md` proposes `POST /auth/switch_tenant`, tenant/facility endpoints and validates the header against membership. OpenAPI must define membership payloads, context switching/session behavior, facility scopes, platform exceptions, and error semantics. PostgreSQL RLS and isolation are backend responsibilities; frontend filtering is never a substitute.
