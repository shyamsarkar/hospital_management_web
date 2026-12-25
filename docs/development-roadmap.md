# Integrated delivery roadmap

## Confirmed direction

The system has three distinct responsibilities:

- **React administration portal:** hospital administration, users, roles, reports and device operations. It is an online control-plane client, not a clinical application.
- **Rails API with PostgreSQL:** the central authority for authentication, authorization, business rules, shared data, APIs and synchronization coordination.
- **Tauri desktop applications:** offline-first clinical workflows using encrypted local SQLite, which synchronize with Rails when connected.

Rails must provide hospital-scoped isolation, browser authentication, membership- and facility-scoped authorization, hospital/department/facility administration, user administration, device management, audit records, dashboard/report APIs, and—in a separately designed later phase—desktop synchronization. A hospital is the tenant boundary; branches are not a feature. Clinical workflows and clinical records do not move into the portal.

## Delivery order

The roadmap is contract-first and vertical-slice based. A later phase may be designed in advance, but it must not be represented as live or be integrated before its dependency gate passes. The existing frontend shell and explicitly labeled synthetic previews are foundation work; they are not evidence that the corresponding APIs exist.

| Phase | Backend deliverables | Portal deliverables | Exit gate |
|---|---|---|---|
| 0. Decision record | Record the confirmed hospital-as-tenant vocabulary (with no branches), multi-hospital membership model, platform-super-admin boundary and RLS approach. Approve the remaining session/CSRF/CORS model, database provisioning and OpenAPI ownership. | Confirm portal scope and final design-token decisions. | Decisions have an owner and are recorded; unresolved choices are not silently encoded in schema or UI. |
| 1. Executable foundations | Provision PostgreSQL for development, test and CI; add backend CI; run database-backed specs; establish migration, rollback, backup and secret-management practices. | Keep the verified React shell, accessibility patterns and frontend CI green; finish independent design-system sign-offs. | A real database-backed Rails test run and both CI pipelines succeed. |
| 2. Identity, hospital isolation and contract | Publish and review the initial versioned OpenAPI document. Implement UUID migrations for hospitals, users, memberships, roles and permissions; server-derived hospital context; RLS and cross-hospital request specs; cookie login/logout/current-user and CSRF behavior. | Generate API types; replace only the login/current-user/hospital-context scaffolds with live API integration and session-expiry handling. | A reachable test environment proves session lifecycle, permission payloads and denied cross-hospital access. |
| 3. Organization and access vertical slice | Implement the approved hospital/facility and membership/user/RBAC endpoints, validation, filtering/pagination and audit events for privileged changes. | Integrate hospital/facility and user/membership/role screens one resource at a time, removing the corresponding synthetic path only after API acceptance passes. | One administrator can complete approved organization and access-management flows against the test environment; server authorization and audit assertions pass. |
| 4. Devices and desktop synchronization | Define the desktop device-authentication and sync contract before transport work. Implement device registration/status/revocation and licensing first; then approved sync status, history, snapshot/conflict metadata and ingestion controls. | Integrate device management and read-only sync monitoring. Require server-confirmed destructive actions and any contracted reauthentication/MFA. | Device isolation, revocation and sync failure/lag behavior are tested end-to-end without exposing clinical payloads. |
| 5. Audit, reporting and platform operations | Implement append-only audit persistence, retention/redaction rules, dashboard/report aggregates and authorized platform tenant/plan/subscription operations. | Integrate audit, reports, settings and platform views only for approved schemas and permissions. | Report/audit visibility is tenant-safe, exports (if any) are authorized, and desktop-originated metadata is redacted. |
| 6. Release readiness | Add rate limiting, security review, operational monitoring, deployment/rollback runbooks and compatibility/deprecation practices. | Add Playwright critical flows; complete accessibility, responsive, browser and performance reviews; publish the portal with compatible API revision tracking. | Security, deployment and operational acceptance criteria are signed off and production smoke tests pass. |

## Non-negotiable gates

Before Phase 2 integration, the backend must provide a reviewed OpenAPI revision and a reachable test environment. The contract must define request/response schemas and examples, cookie/CSRF/CORS behavior, effective permissions, tenant/facility scope, validation and error semantics, filtering/pagination/sorting, compatibility policy and all mutation idempotency/retry rules.

Hospital context is always derived and authorized by Rails. `X-Tenant-Id` may be a temporary compatibility hint only and is never authority. Browser sessions use `httpOnly` cookies; browser code does not store authentication tokens. PostgreSQL is authoritative for shared control-plane data, and all money values are integer paise. No PHI belongs in browser storage, URLs, logs, analytics or portal fixtures.

## Current position

- Portal: the foundation shell and isolated synthetic previews exist; live API integration is blocked at Phase 2.
- Backend: the API foundation and initial hospital-isolation migration exist (`/api/v1/health`, versioning, error envelopes, PostgreSQL configuration, UUID schema and RLS policies); the migration has not run locally, and there is no authentication, resource endpoint or OpenAPI document yet.
- Immediate next task: verify the backend CI run, which provisions PostgreSQL and executes the approved hospital-isolation migration with database-backed RLS tests, while the initial identity OpenAPI slice is reviewed.
