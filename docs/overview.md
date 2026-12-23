# Web portal overview

## Purpose

The web application is an administration interface for the HMS Rails control plane. It supports hospital/tenant administrators and platform super administrators with organization, access, device, licensing, synchronization-health, audit and subscription administration. It does not host clinical workflows.

## System context

```mermaid
flowchart LR
  Admin[Hospital administrator] --> Web[React admin portal]
  Super[Platform super administrator] --> Web
  Web -->|HTTPS JSON API, cookie session| Rails[Planned Rails control plane]
  Rails --> PG[(PostgreSQL, authoritative shared data)]
  Desktop[Tauri desktop: React + Rust + SQLCipher] -->|signed device sync and backup APIs| Rails
  Desktop -. clinical workflows remain local .-> Local[(Encrypted local database)]
```

The Rails API/backend is planned in an external/shared repository; this web repository does not contain Rails. The nearby `hospital_management` repository identifies itself as the desktop app and its `docs/api-design.md` is a control-plane reference, not proof of a Rails implementation or generated OpenAPI contract. See [API integration](frontend-api-integration.md).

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
- [Development roadmap](development-roadmap.md), [testing](testing-strategy.md), [deployment](deployment.md)
