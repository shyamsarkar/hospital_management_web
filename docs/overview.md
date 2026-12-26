# Web portal overview

## Purpose

The web application is the centrally connected Manage Hospital web interface backed by the Rails control plane. It provides hospital/tenant administration and platform super-admin capabilities and will **eventually support equivalent hospital business functionality** to the offline-first desktop application (clinical parity is **not yet implemented**, and the approved D4.1 synchronization scope remains unchanged).

## System context

```mermaid
flowchart LR
  Admin[Hospital administrator] --> Web[React admin portal]
  Super[Platform super administrator] --> Web
  Web -->|HTTPS JSON API, cookie session| Rails[Rails control plane]
  Rails --> PG[(PostgreSQL, authoritative shared data)]
  Desktop[Tauri desktop: React + Rust + SQLCipher] -->|signed device sync and backup APIs| Rails
  Desktop -. clinical workflows remain local .-> Local[(Encrypted local database)]
```

This monorepo contains the Rails API foundation in `backend/`. The nearby `hospital_management` repository is the desktop app and its `docs/api-design.md` is a control-plane reference, not an approved API contract. The foundation does not yet provide authentication, resource APIs or a generated OpenAPI document. See [API integration](frontend-api-integration.md).

## Operating assumptions

- Rails owns shared identity, membership, authorization, tenant metadata and control-plane records.
- Tenant administrators can only act within memberships and permissions accepted by Rails.
- Platform super-admin operations use a separate route area and elevated backend policy.
- Desktop clinical operation remains available offline. Web administration normally requires the Rails API.
- Sync dashboards display backend-reported state only; they do not perform desktop sync.

## Related documents

- [System architecture](architecture.md)
- [Requirements](requirements.md) and [module requirements](modules/)
- [Frontend architecture](frontend-architecture.md)
- [Design system](frontend-design-system.md)
- [Authentication](authentication.md), [authorization](authorization.md), [tenancy](multi-tenancy.md)
- [Synchronization architecture](synchronization-architecture.md)
- [Development roadmap](development-roadmap.md), [testing](testing-strategy.md), [deployment](deployment.md)
