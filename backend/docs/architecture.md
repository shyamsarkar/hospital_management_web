# Architecture

## Implemented structure

```
app/
  controllers/
    application_controller.rb            # ActionController::API base + Api::ErrorHandling
    concerns/api/error_handling.rb       # centralized JSON error envelopes
    api/v1/base_controller.rb            # X-Api-Version header; future auth seam
    api/v1/health_controller.rb          # GET /api/v1/health
    api/v1/errors_controller.rb          # unmatched /api route 404 envelope
  models/application_record.rb
  presenters/api/v1/health_presenter.rb  # response payload builder
  services/
    api/meta.rb                          # application name, API version constants
    health/db_check.rb                   # SELECT 1 connectivity probe
config/
  routes.rb                              # /api/v1 namespace + catch-all 404
  database.yml                           # env-driven PostgreSQL config
  environments/*.rb                      # trimmed API-only configuration
  initializers/cors.rb                   # allowlist-only CORS
spec/
  requests/api/v1/                       # health + error envelope specs
  presenters/api/v1/                     # payload shape specs
  services/                              # DbCheck and Meta specs
  routing/                               # versioned-routing specs
```

Design rules:

- Controllers stay thin; response shaping lives in presenters, probes and future business rules in services.
- Every error path renders the same envelope `{"error":{"code","message","request_id"}}`; internal exception details are logged server-side only.
- No speculative abstractions: no serializers gem, no service bus, no microservice split.

## Approved hospital-isolation model

The distinctions below are architectural requirements, not final product decisions.

### Hospital as the tenant boundary

- A **hospital** is the commercial and isolation boundary: it is the entity that signs up, is billed in integer paise, owns devices/licenses, and whose data must be isolated from every other hospital.
- There is no separate `tenants` table and no branch feature. Facilities and departments may later nest under a hospital.
- Every hospital-scoped record carries `hospital_id`; cross-hospital access is denied by PostgreSQL Row-Level Security and backend authorization.

### Proposed entity sketch

- `hospitals` — commercial and operational isolation units; facilities/departments will nest under hospitals when their requirements are approved.
- `users` — global identities (email, credentials, status). Users are platform-global, not hospital-local.
- `hospital_memberships` — many-to-many join between users and hospitals, carrying role assignment and scope. One user may hold memberships in several hospitals, possibly with different roles.
- `roles` and `permissions` — hospital role definitions plus permission codes granted per role; membership selects the role. Permission tables are a later migration.
- `users.global_role` — currently supports `none` or `super_admin`; the global super-admin path is distinct from a hospital membership role.
- Hospital-scoped resources (devices, sync records, audit events) reference `hospital_id`.

### Permission tiers

- **Platform super-admin**: operates above hospitals (plans, subscriptions, cross-hospital device registry). Powers are a separate global role.
- **Hospital administrator**: operates inside one membership scope. A hospital admin must not gain platform powers such as plan changes.
- Enforcement is server-side only; the frontend mirrors permissions for UX and never acts as authority.

### Isolation strategy (database-backed foundation verified locally)

PostgreSQL Row-Level Security is keyed on a transaction-local `app.current_hospital_id` set only by `Tenancy::HospitalContext` after server-side authentication/authorization. `app.current_user_id` permits only the signed-in user and their own memberships to be read while Rails derives a hospital selection; `app.is_platform_super_admin` permits the separately authorized global path. The client never sets these values; `X-Tenant-Id` is not authority. The migration forces RLS for `hospitals`, `users`, `roles`, and `hospital_memberships` so an omitted application query scope does not disclose another hospital's records.

The `hms_api` runtime role is a non-superuser, has `NOBYPASSRLS`, and owns no application tables. Local PostgreSQL-backed RSpec verifies forced RLS, denied cross-hospital reads/writes, and denial of global/system-role and membership assignment changes from a hospital context. The `hms_migrator` role owns local databases and runs migrations separately.

This verifies the RLS foundation only. Authentication and endpoint-level RBAC do not exist yet; trusted Rails code must verify identity/permissions before setting the server-only context. The app role can access the database but must never derive authority from a client-supplied tenant id.

## Desktop synchronization (future)

The Tauri desktop application remains the clinical system of record offline. Planned backend responsibilities: device registration/activation/revocation, signed device authentication, sync status and conflict/snapshot metadata, and ingestion of desktop audit events. No transport exists yet.

## Web portal contract (future)

The React portal (`../frontend`) must consume an approved OpenAPI contract generated from this backend. Until a reviewed spec exists, the portal continues to run its synthetic fixtures without claiming live endpoints.
