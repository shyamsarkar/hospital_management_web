# System architecture

**Status:** the portal foundation and Rails API foundation are implemented in this monorepo; live portal API integration, authentication, resources and the OpenAPI contract are not.

## Three application boundaries

1. **Rails API/control plane (`backend/`):** PostgreSQL-backed authority for authentication, RBAC, hospitals, facilities, memberships, devices, licensing, sync/backup metadata and audit records. A hospital is the tenant/isolation boundary; the foundation API exists, while resource and authentication capabilities remain planned.
2. **React web application (`frontend/`):** centrally connected MUI-based interface for hospital administration, platform Super Admin operations, and — in future approved phases — full parity with desktop hospital business workflows (not yet implemented; current D4.1 synchronization scope is unchanged). It has no direct database access and requires connectivity for normal operations.
3. **Tauri desktop (`../hospital_management/`):** clinical app built with React, TypeScript, Rust, Tauri 2 and SQLCipher. UI calls Rust commands, not REST. Local clinical workflows remain available offline and synchronize through a device API when connectivity returns.

```mermaid
flowchart TB
  Browser[Admin browser: React + TS + MUI] -->|HTTPS /api/v1; cookie session| API[Rails API]
  API --> DB[(PostgreSQL)]
  Client[Desktop React UI] -->|Tauri commands| Core[Rust hms-core]
  Core --> Local[(SQLCipher SQLite)]
  Core -->|signed device requests; sync/backup| API
```

## Authority, tenancy and authorization

Rails is authoritative for shared data and permissions. A hospital/tenant boundary is derived from authenticated identity, membership and server policy. `X-Tenant-Id`, if used, is a context hint validated by the backend and never authority. Platform super-admin access is separately authorized and audited. UI permission gates improve navigation only; backend checks protect every request. See [authorization](authorization.md) and [multi-tenancy](multi-tenancy.md).

## Offline and synchronization

The desktop app owns local clinical data and offline workflows. Device identity/signatures, sync sequence, snapshots, restore, device epoch fencing and conflict policy belong to the backend/desktop contract. The web portal reads aggregate status and history where APIs permit; it does not hold an offline clinical cache or resolve clinical conflicts. The current reference contract describes one-way desktop ingestion plus restore/replay; final behavior must be confirmed against the backend OpenAPI and desktop synchronization docs.

## Security and extensibility

Use HTTPS, secure cookie sessions and CSRF protection for browser requests; device authentication is distinct from browser authentication. Keep tenant isolation server-side, minimize sensitive data, validate input server-side, and audit privileged mutations. Use an explicit API version and generated types when a reviewed OpenAPI spec exists. New control-plane modules should be added behind documented endpoint and permission contracts without moving clinical ownership into the portal.

## Evidence and unresolved design items

The inspected `../hospital_management/docs/api-design.md` lists proposed phases/endpoints and says the repo is the desktop application. Rails now exists at foundation level in `backend/`, but no OpenAPI file or portal feature API exists. Exact Rails deployment topology, production API origin, final browser session/CSRF details, route permission codes, dashboard aggregation schemas, and endpoint-level pagination/filter schemas remain backend decisions. Princess Computer source is available for reference; approved assets and exact web adaptation are documented as dependencies in [design system](frontend-design-system.md).
