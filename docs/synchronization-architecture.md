# D4.0 — Desktop Synchronization Architecture

**Status:** D4.0.4 proposed decisions complete; owner approval required before D4.1. No synchronization endpoint or synchronization code is implemented.

## Owner approval register

The final owner decision list is [synchronization-approval-register.md](synchronization-approval-register.md). No register row is owner-approved until an explicit owner decision is recorded. D4.1 remains blocked while any required row is `PROPOSED` or `DEFERRED`.

## Purpose

This document defines how an offline-first desktop application exchanges hospital-scoped clinical and administrative changes with the Rails control plane. The desktop database remains the offline system of operation; Rails remains authoritative for shared identity, authorization, hospital isolation and server-confirmed synchronized records.

Clinical entity names and field schemas are not inferred because no authoritative desktop data model is available in this repository.

## System ownership

| Category | Desktop | Rails/PostgreSQL | Conflict policy |
|---|---|---|---|
| Credentials, membership, central role and permission | Cache for offline UI only | Authoritative | Server session and `/auth/me` decide online authority |
| Hospital metadata | Read cache | Authoritative | Pull only unless a later contract approves writes |
| Devices and licensing | Local status plus secure token | Authoritative registration/revocation | Human or server policy |
| Clinical records | Offline creation/edit/delete | Central authority after acknowledgement | Never silently overwrite; preserve both values |
| Reference data | Read cache | Authoritative | Pull only until ownership is approved |
| Audit and sync telemetry | Local pending telemetry plus local history | Authoritative committed event stream | Append-only server records |
| Server change sequence | No authority | Authoritative durable change cursor | Exclusive server-generated opaque cursor |

Client timestamps are evidence only. Rails uses PostgreSQL server commit time and durable change-log sequencing for ordering.

## Hospital and authorization boundaries

Every upload and pull:

- Uses an authenticated bearer session.
- Validates that the session is active and not expired/revoked.
- Revalidates active hospital membership and `synchronization.*` permissions for the requested hospital context.
- Treats `X-Tenant-Id` and a body `hospital_id` as a context hint only.
- Sets PostgreSQL RLS context only from verified membership.
- Rejects cross-hospital `entity_id`, base-version, or change-payload references.

Desktop permissions are cached for offline UI only. They cannot grant an online synchronization operation.

## Entity authority matrix

The following decisions are defaults for D4.0 and are not yet implemented:

| Entity | Offline create/update/delete | Server authority | D4.1–D4.5 gate |
|---|---|---|---|
| Identity, membership, role, hospital | No | Rails | Already defined |
| Device registration/license | No | Rails | Device lifecycle contract |
| Patient/appointment/consultation/prescription/lab/pharmacy/billing/IPD records | Offline operation may be permitted; exact fields unresolved | Rails acknowledges and resolves conflicts | Clinical entity contract approval |
| Audit events | Local event first | Rails append-only acknowledgement | Retention/redaction approval |
| Synchronization status/conflicts | Local cache | Rails authoritative | D4.4 conflict model |

Clinical, patient and consultation fields must come from the desktop repository's reviewed schema in D4.1. They must not be invented here.

## Desktop outbox

The desktop should keep one durable SQLCipher transaction for local state and outbox state.

```mermaid
stateDiagram-v2
  [*] --> pending
  pending --> processing
  processing --> acknowledged
  processing --> failed
  failed --> pending: retry policy allows
  failed --> conflict: server requires human resolution
  conflict --> pending: explicit resolution acknowledged
  acknowledged --> [*]
```

Required outbox fields:

- `change_id`: client-generated UUID, stable across retries.
- `schema_version`: integer contract version.
- `entity_type`: allowlisted entity identifier.
- `entity_id`: UUID or an approved stable identifier.
- `operation`: `upsert` or `delete`.
- `base_version`: server version/epoch used for conflict detection.
- `payload`: operation payload; sensitive fields remain encrypted locally.
- `hospital_id`: context hint only.
- `device_id`: registered server device ID.
- `local_state`: `pending`, `processing`, `failed`, `conflict`, or `acknowledged`.
- `attempt_count`, `next_attempt_at`, `last_error_code`, `created_at`, `updated_at`.

`pending` means durable and retryable. `processing` means at most one worker owns the item. A crash may leave processing items; startup safely returns them to pending or failed according to age and server evidence.

Silently dropped records are prohibited. An acknowledged item may be compacted only after server acknowledgement and local verification.

## Upload sequence

```mermaid
sequenceDiagram
  participant D as Desktop
  participant O as SQLCipher Outbox
  participant R as Rails
  participant P as PostgreSQL

  D->>O: Start local transaction
  D->>O: Persist change_id, payload, base_version
  D->>R: POST batch with Idempotency-Key
  R->>R: Authenticate + validate membership/permission
  R->>P: Atomic batch processing
  P-->>R: acknowledged, conflict, or rejected
  R-->>D: per-change results
  D->>O: Transactionally mark acknowledged/conflict/failed
```

Rules:

- Maximum upload batch: 100 changes.
- Maximum JSON body: 2 MB; exact limits require load testing.
- Each batch has a separate `Idempotency-Key`.
- An idempotency key is scoped to authenticated user, device, and hospital.
- Key format: `synchronization-v1:<UUID>`.
- Repeat a previously processed key with the same canonical request: return the original result.
- Repeat with a different payload: return `409 idempotency_key_reused`.
- Timeouts are unknown operations; the same key and request must be retried.

Server processing should create an idempotency receipt containing the key, canonical request hash, status, per-change results, and receipt expiry.

## Change tracking and pull

Server changes use PostgreSQL server commit time plus a monotonic, opaque `sync_cursor`.

```mermaid
sequenceDiagram
  participant D as Desktop
  participant R as Rails
  participant P as PostgreSQL

  D->>R: GET pull?cursor=opaque&limit=200
  R->>R: Authenticate and select verified hospital
  R->>P: Read durable change log after cursor
  P-->>R: ordered server changes plus next_cursor
  R-->>D: changes, cursor, has_more
  D->>D: Begin local SQLCipher transaction
  D->>D: Apply changes
  D->>D: Persist next_cursor only after apply succeeds
```

The cursor is opaque to clients. It must represent a durable transaction boundary rather than a floating wall-clock timestamp.

Recommended change-log fields:

- `change_id`
- `hospital_id`
- `entity_type`
- `entity_id`
- `operation`: `upsert` or `delete`
- `server_version`
- `occurred_at`
- `payload` or tombstone metadata
- `source_device_id`
- `source_client_change_id`

Deletion is a tombstone containing entity type, ID, server version and deletion reason. Clinical payloads must not be copied into general audit logs.

Pagination:

- Maximum pull batch: 200 changes.
- `limit` must be between 1 and 200.
- The response includes `next_cursor`, `has_more`, and `as_of` metadata.
- Repeating the same cursor and parameters returns the same page unless expired.
- The desktop applies a page in one local transaction and advances its cursor only after commit.
- An interrupted download does not advance the cursor.

Cursor retention is not owner-approved with a fixed 24-hour production policy. Long offline periods must use an explicit resnapshot/reconciliation design. An expired cursor returns `410 cursor_expired` and requires an owner-approved, bounded rebuild that preserves existing local state.

## Conflict resolution

Every server-side mutation must validate `base_version`.

| Data class | Default policy |
|---|---|
| Append-only records with no overlapping update fields | Server merge if field-level ownership is defined |
| Independent field updates | Three-way merge may be considered |
| Concurrent changes to the same clinical field | Preserve both values; require human resolution |
| Finalized, dispensed, billed, or posted records | Reject mutable conflict; require explicit correction workflow |
| Deletes versus edits | Preserve both; never silently resurrect or delete |

Conflict responses preserve:

- `conflict_id`
- entity type and entity ID
- local change ID
- server and client base versions
- conflicting server value
- rejected client value
- conflict reason
- required resolution action
- server timestamps

The contract does not silently return last-write-wins as success. Resolution requires an explicit approved resolution payload and audit event.

Mergeable versus human-review fields must be resolved by D4.1 clinical-domain approval.

## API contract summary

The proposed versioned sync contract is in [openapi-sync-v1.yaml](/home/shyam/Projects/hospital_management_web/backend/docs/openapi-sync-v1.yaml). It defines:

| Operation | Method | Path |
|---|---|---|
| Upload desktop changes | `POST` | `/api/v1/sync/changes:upload` |
| Pull server changes | `GET` | `/api/v1/sync/changes:pull` |
| Synchronization status | `GET` | `/api/v1/sync/status` |
| Conflict detail | `GET` | `/api/v1/sync/conflicts/{conflict_id}` |
| Resolve conflict | `POST` | `/api/v1/sync/conflicts/{conflict_id}:resolve` |

Authentication uses the existing bearer session contract. The contract does not add refresh, device activation or a second session mechanism.

## Failure and retry matrix

| Failure | Server behavior | Desktop behavior |
|---|---|---|
| 400 validation | Reject invalid payload | Correct schema/client bug; do not blind retry |
| 401 unauthorized | No operation | Restore/refresh session; preserve outbox |
| 403 forbidden | Deny hospital/permission/action | Stop; do not retry until membership/permission changes |
| 409 conflict | Preserve change and server value | Store conflict; do not replace local record |
| 409 idempotency mismatch | Reject reused key | Generate a new key only for a new canonical batch |
| 410 cursor expired | Require resnapshot | Preserve local data; rebuild under approved policy |
| 429 throttled | Retry after server guidance | Back off; preserve outbox |
| 500/timeout | Unknown or processing outcome | Retry using the same idempotency key |
| 503 unavailable | Network/service unavailable | Preserve local state; retry later |

No automatic clinical mutation retry with a changed payload is allowed. A timeout retry must reuse the original canonical payload and idempotency key.

## Testing requirements

D4.1–D4.5 must test:

- Offline desktop operations leave durable pending changes.
- Network interruption during upload and crash between processing and acknowledgement.
- Duplicate upload with identical and changed payloads.
- Cursor pagination and transactionally advancing local cursors.
- Expired or reused cursors.
- Concurrent web and desktop edits.
- Conflict preservation and explicit resolution.
- Revoked/expired sessions.
- Cross-hospital entity IDs and hints.
- Permission denial.
- 100-item and body-limit boundaries.
- Database transaction rollback and no partial batch acknowledgement.
- Client crash in processing state.

## Implementation milestones

- **D4.1 Entity discovery and ownership:** approve clinical entity schemas and offline authority boundaries.
- **D4.2 Durable desktop outbox:** implement outbox, crash recovery and acknowledgement.
- **D4.3 Idempotent server upload:** add migrations, batch processing, receipts and conflict storage.
- **D4.4 Server change log and pull:** implement cursor, tombstones, pagination and local cursor commit.
- **D4.5 Conflict resolution and operations:** implement explicit resolution, status/observability and retention.

## Unresolved decisions

- Exact clinical entity catalog and field-level merge ownership.
- Whether all desktop changes are accepted by the server or certain entities remain local-only.
- Maximum practical synchronized payload and batch size.
- Cursor and receipt retention periods.
- Conflict resolution roles and workflow.
- Device registration and signed-device identity, not yet implemented.
- Whether web edits participate in the same change log.
- Tombstone retention and deletion privacy policy.
- Final desktop role permission identifiers for synchronization.

## D4.0.4 final proposed decisions

### Versioning contract

The synchronization contract distinguishes three independent values:

| Value | Source | Meaning |
|---|---|---|
| `local_version` | Desktop aggregate `version INTEGER` | Optimistic-concurrency value in the desktop row at outbox creation |
| `base_server_version` | Last acknowledged Rails projection | Opaque server version used as the basis for this change; `null` for a new server record |
| `server_version` | Rails | Opaque server-issued projection version returned after acknowledgement or pull |

- The desktop `change_log.version` maps to `local_version`.
- `base_server_version` is never derived from a desktop timestamp or local integer.
- Conflict responses expose `local_version`, `base_server_version`, and `server_version`.
- `server_version` is never interpreted or compared by the desktop.

### Final initial synchronization scope

| Entity | Proposal | Authority |
|---|---|---|
| Facility/device mapping | Included as D4.1 prerequisite | Rails hospital/device mapping is authoritative |
| Providers | Included | Desktop UUID and display fields synchronize; provider is not assumed to be a Rails login user |
| Patients | Included as aggregate vertical slice | Desktop-local until acknowledged; server projection thereafter |
| Appointments | Included with append-only history | Server serializes slot allocation |
| Appointment history | Included | Append-only |
| Audit/access metadata | Deferred | Local-only; no D4.1 synchronization |

Deferred:

- Consultations and amendments
- Prescriptions and items
- Laboratory orders/results
- Pharmacy, dispensing and stock
- Billing, invoices and payments
- Admissions, beds and transfers
- Local users, local sessions and recovery codes
- Counter tables and report records

### Facility mapping

`facility_profile(id=1)` is a desktop local singleton and not tenant authority.

- A server-authorized device registration process maps device, facility profile and Rails hospital.
- Server membership and active device assignment are revalidated on every operation.
- `X-Tenant-Id` and body `hospital_id` are hints only.
- Hospital reassignment requires an authorized, audited process outside normal clinical outbox changes.

### Provider mapping

- Desktop UUIDv7 `providers.id` remains the stable provider ID.
- A provider may optionally map to a Rails user ID.
- A provider record never grants central membership or permissions.
- `active=0` represents provider deactivation.
- Local offline actor authorization remains separate from server provider identity.

### Audit policy

Audit/access synchronization is DEFERRED from D4.1. When it is later approved, the only candidate synchronized fields are:

- Event ID
- Hospital ID
- Device ID
- Redacted actor mapping
- Role code
- Resource type
- Resource ID
- Operation ID
- Action
- UTC timestamp
- Redacted result/error code

Never synchronize raw session tokens, password/recovery secrets, clinical narrative, patient names/MRN, diagnosis details or financial amounts in audit payloads.

Audit and access events remain local-only for D4.1 and are not synchronized. If later approved, they must be append-only and deduplicate by event ID.

### Conflict and transaction policy

- Patient updates require `local_version` and `base_server_version` checks. Sensitive identity, allergy and consent conflicts require explicit resolution.
- Patient soft-delete uses a tombstone and never hard-deletes server records.
- Appointment create/reschedule is processed atomically and serializes slot allocation.
- Stale appointment versions or conflicting slot leases return a conflict.
- Duplicate upload uses the original Idempotency-Key and canonical payload hash.
- Aggregate parent/child changes are applied in one server transaction where an aggregate atomicity contract is approved.
- Independent per-change results are allowed only for explicitly independent aggregates.
- Cursor advancement occurs only after the full desktop page is applied transactionally.
- Interrupted pulls replay safely and do not advance the cursor.
- Retried timeout requests reuse the unchanged key and payload.

### Retry policy

- `400/422/403/401` are not blindly retried.
- `401` preserves the outbox until authentication is restored.
- `403` preserves the outbox until membership or permission state is refreshed.
- `409` stores the conflict or rejects mismatched idempotency and does not change the payload.
- `410` requires a bounded resnapshot.
- `429/500/503` retry with exponential backoff and the original idempotency key.

## D4.0.3 verified desktop reconciliation

### Assessment incorporated

The desktop assessment establishes SQLCipher SQLite v14 with 44 application tables plus `schema_migrations`, a singleton local facility, a dedicated outbox (`change_log`), local conflict evidence (`sync_conflicts`), and append-only audit/access/history tables.

Desktop IDs are predominantly UUIDv7 text IDs. Human-facing codes are separate unique text fields allocated by singleton counters. Counter tables are local allocation state and are not synchronization entities.

The existing desktop outbox is:

- Monotonic local `seq`
- Stable `event_id`
- `device_epoch`
- `entity_type` and `entity_id`
- Integer `version`
- Integer `schema_version`
- Canonical `payload_json`
- `deleted=1` tombstone flag
- Payload SHA-256
- UTC event timestamps
- Batch, retry and acknowledgement state
- 100-event and 512 KB batch limits
- UUIDv7 batch ID

These are verified existing fields. The following are proposed contract additions:

- Canonical aggregate parent/child payload schemas
- Server acknowledgement ID and server version
- Hospital/facility mapping
- Rails base/remote version semantics
- Explicit server tombstone fields
- Idempotency receipt
- Server opaque pull cursor

### Verified entity catalog

| Desktop table/aggregate | Rails counterpart | Initial scope | Relationship | Identifier and version |
|---|---|---|---|---|
| `facility_profile` | No facility Rails model | Do not synchronize clinical rows until mapping exists | Singleton local facility | Existing singleton ID `1`; requires explicit Rails hospital/device mapping |
| `providers` | None | Pull/dependency candidate | Used by appointments, consultations, prescriptions, laboratory, billing and admissions | Text UUIDv7 ID; `version INTEGER`; active code uniqueness |
| `patients` | None | Push candidate only after field/merge approval | Root for appointments, clinical and financial aggregates | Text UUIDv7 ID; `mrn` unique; `version INTEGER`; `deleted INTEGER` |
| `appointments` / `appointment_history` | None | Push aggregate candidate | Patient/provider parent; history append-only | UUIDv7 IDs; appointment code; `version INTEGER`; history is child event trail |
| `consultations` / `consultation_amendments` | None | Deferred | Patient/provider/optional appointment parent | UUIDv7; `version INTEGER`; amendments are append-only snapshots |
| `prescriptions` / `prescription_items` | None | Deferred | Patient/provider/optional consultation parent | UUIDv7 aggregate/line IDs; parent `version INTEGER`; child `ON DELETE CASCADE` |
| `lab_orders` / `lab_order_items` | None | Deferred | Patient/provider/optional consultation parent | UUIDv7 aggregate/item IDs; parent `version INTEGER` |
| `pharmacy_items` | None | Deferred | Root catalog item | UUIDv7; `version INTEGER`; active code uniqueness |
| `pharmacy_batches` | None | Deferred | Pharmacy item child | UUIDv7; `(item_id,batch_number)` unique |
| `dispense_records` / `dispense_items` | None | Deferred | Prescription/patient/batch/item children | UUIDv7; transaction status/void; parent `version INTEGER` |
| `invoices` / `invoice_items` | None | Deferred | Patient/provider parent; paise totals | UUIDv7; parent `version INTEGER`; integer paise fields |
| `payments` | None | Deferred | Invoice child | UUIDv7; receipt code; void/status; append/void event |
| `wards` / `beds` | None | Deferred | Ward parent of bed | UUIDv7; `(ward_id,bed_number)` unique; version fields |
| `admissions` / `bed_transfers` | None | Deferred | Patient/provider/ward/bed aggregate | UUIDv7; admission code; append-only transfer history |
| `audit_logs` / `patient_access_logs` | `audit_events` exists | Metadata-only push candidate | Hospital/user/device/domain resource | Existing audit UUID or stable event UUID; append-only |
| `local_users` / `local_sessions` / `auth_recovery_codes` | Central auth is Rails | Local-only | Local authorization and offline grace | Do not synchronize passwords, recovery codes or raw/session digests |
| `roles` / `permissions` / `role_permissions` | Rails roles/permissions exist but are separate | Local-only snapshot | Local offline role mapping | Role codes and permission codes; no central grant inference |
| `change_log` / `sync_conflicts` / `sync_cursors` / `device_state` | Proposed sync server tables | Local-only control | Desktop batch/device control | Keep local; never send internal control tables as clinical entities |

### Final initial synchronization scope

The initial release should not synchronize consultations, prescriptions, laboratory results, pharmacy stock, dispensing, billing/payments, admissions or bed transfers until their transaction and append/void semantics are approved.

The only proposed first aggregate candidates are:

1. `providers` and `facility_profile` mapping
2. `patients`
3. `appointments` and `appointment_history`
4. Audit and access metadata without clinical payload

The assessment's 44 application tables may define later vertical slices, but no Rails table currently implements those clinical entities.

### Existing field reconciliation

Desktop fields already exist and should be preserved:

- Patient: UUID, MRN, demographics/profile fields, allergies, consent, actors, `version`, `deleted`, timestamps.
- Appointment: UUID, code, patient/provider, date/time/zone, status, cancellation, `version`, `deleted`, timestamps.
- Provider: UUID, code, name, specialty, phone, active, `version`, timestamps.
- Audit/access/history: stable text IDs, actors, resource identifiers, summaries, append-only timestamps.

The contract must not treat `*_counters`, MRN/appointment counters or local singleton IDs as synchronization data.

### Aggregate and dependency order

Verified proposed order:

1. Facility/device mapping
2. Providers
3. Patients
4. Wards/beds where separately approved
5. Pharmacy items/batches where separately approved
6. Appointments and history
7. Consultations and amendments
8. Prescriptions and items
9. Laboratory orders/items
10. Dispense records/items
11. Invoices/items/payments
12. Admissions/transfers
13. Audit/access/history/amendment events

Parent and child rows must be uploaded as an aggregate or in a deterministic dependency order. The server must not dispatch one SQLCipher child before its parent.

### Tombstones and deletion

- Soft-deleted desktop entities retain `deleted=1`; this is a lifecycle tombstone, not a hard delete.
- Child cascade deletion is not a synchronization contract. Children must be represented in the parent aggregate or explicit child operation.
- Void events for consults, prescriptions, lab orders, dispensing, invoices and payments remain lifecycle tombstones, not hard deletion.
- Append-only history/amendment/access/audit rows are never updated or hard-deleted.

### Reconciliation decisions

- `base_version` should map to the desktop `version` at upload time.
- `schema_version` is the desktop batch and entity contract version.
- `server_version` is proposed and server-generated.
- `entity_id` and desktop UUIDv7 values remain stable and are not reassigned.
- Local MRN/appointment/prescription/lab/invoice/receipt/admission counters are not transmitted; server uniqueness/counter policy must be defined separately.

## D4.0.2 reconciliation

### Desktop assessment availability

The referenced `docs/synchronization-schema-assessment.md` was not present in `/home/shyam/Projects` or the accessible session/project file paths. Therefore desktop table names, primary-key types, existing local timestamps, offline relationships and aggregate boundaries cannot be verified. This reconciliation uses only the existing monorepo evidence and explicitly marks desktop-specific details unresolved.

No Rails clinical model exists. The only implemented Rails domain tables are hospitals, users, roles, hospital memberships, auth sessions and audit events.

### Definitive proposed entity catalog

The following is a proposed initial-release catalog. “Desktop table” and “Rails counterpart” are not claims that the desktop or Rails schema has those exact names.

| Entity/aggregate | Desktop table or aggregate | Rails counterpart | Required | Local-only | Parent/children | Identifier | Sensitive data |
|---|---|---|---|---|---|---|---|
| Patient profile | Unverified desktop patient aggregate | None implemented | Proposed initial | No | Patient -> identifiers/contacts/addresses, as defined by desktop assessment | Stable UUID; no name/email as identity | Very sensitive; encrypt at rest locally and minimize server pull |
| Appointment | Unverified desktop appointment aggregate | None implemented | Proposed initial | No | Patient -> appointment -> visit/provider references | Stable UUID plus server version | Scheduling and patient linkage; tenant scoped |
| Consultation | Unverified desktop consultation aggregate | None implemented | Deferred for initial clinical release | No | Patient/appointment -> consultation -> amendments | Stable UUID plus immutable amendment IDs | Highest sensitivity |
| Prescription | Unverified desktop prescription aggregate | None implemented | Deferred | No | Patient/consultation -> prescription -> lines/amendments | Stable aggregate and line UUIDs | Medication and diagnosis data |
| Laboratory | Unverified desktop laboratory aggregate | None implemented | Deferred | No | Patient -> order -> specimen/result/amendments | Stable order/result UUIDs | Diagnostic and clinical data |
| Pharmacy | Unverified desktop stock/transaction aggregate | None implemented | Deferred | No | Hospital -> stock item -> transaction lot/batch | Stable item/transaction UUID and quantity epoch | Controlled/high-integrity inventory |
| Billing | Unverified desktop billing aggregate | None implemented | Deferred | No | Patient/consultation -> invoice -> invoice lines/payment | Stable invoice/payment UUID; immutable server numbers | Financial and patient linkage |
| IPD admission | Unverified desktop admission aggregate | None implemented | Deferred | No | Patient -> admission -> bed/ward/transfer | Stable admission/transfer UUID | Clinical and location-sensitive |
| Bed and ward | Unverified desktop reference aggregate | None implemented | Local cache or later | Unresolved | Hospital -> ward -> bed | Stable UUID | Operational location |
| Audit/access event | Local sync audit plus access log | `audit_events` exists | DEFERRED | No clinical payload | Hospital/user/device -> event | UUID server ID, append-only | IP, actor and device metadata are sensitive |
| Hospital/device/membership | Existing identity tables/device future table | `hospitals`, `hospital_memberships`, users/roles, future device models | Pull identity; no clinical sync | No | Hospital -> membership/device | Existing UUIDs | Membership and role metadata |
| Sync cursor/receipt/conflict | Desktop outbox is proposed | Proposed server tables | Required | No server; local state | Hospital/device/batch/change/conflict | UUID plus opaque cursor | Must not contain raw PHI in sync receipts |

Initial release should exclude consultation amendments, detailed laboratory results, prescription dispensing, pharmacy stock transactions, billing payment synchronization, admissions and bed transfers until their clinical schemas, finality rules and permissions are approved.

### Ownership and acknowledgement

Offline write authority is temporary. It means the desktop may create a local record before connectivity is available. It does not grant server ownership or finality.

Before acknowledgement:

- The desktop owns the local edit and outbox state.
- The server is unaware of or has not committed the change.
- The record remains local and may require conflict resolution.

After acknowledgement:

- Rails owns the authoritative server record and server version.
- The desktop must replace provisional state with the server acknowledgement or server change.
- The acknowledgement is evidence of committed state, not a guarantee that another client has not edited it since.

After synchronization:

- Rails and the desktop share a server-confirmed logical record but may hold different revision states.
- A server-confirmed record is not silently overwritten by a stale desktop base version.
- The desktop may retain a local copy for offline use.

### Scope decision

| Domain | Initial synchronization decision | Reason |
|---|---|---|
| Patient profiles | First aggregate candidate | Cross-cutting and needed by appointments |
| Appointments | First aggregate candidate | Slot allocation requires server concurrency enforcement |
| Consultations | Deferred | Amendment/finalization semantics unresolved |
| Prescriptions | Deferred | Dispensing and cancellation need clinical finality rules |
| Laboratory | Deferred | Results/amendments require clinical review |
| Pharmacy | Deferred | Stock depletion needs transactional integrity |
| Billing/payments | Deferred | Financial idempotency and immutable posting rules unresolved |
| IPD/beds/transfers | Deferred | Facility/bed model is unresolved |
| Audit/access logs | DEFERRED | Local-only; no clinical payload synchronization in D4.1 |

### Concurrency rules

| Operation | Proposed safe rule |
|---|---|
| Patient update | Versioned field merge only for unfinalized fields; conflicting identity/contact changes require human review |
| Appointment allocation | Server transaction atomically reserves slot and rejects stale capacity/base version |
| Prescription cancellation/dispensing | Append-only status transition; cancellation or dispensing must use server transition rules |
| Laboratory amendments | No overwrite; append a versioned amendment and preserve original result |
| Stock depletion | PostgreSQL transaction serializes stock movement and rejects insufficient quantity |
| Invoice/payment | Create append-only server commands; never update a posted invoice or payment through a generic sync change |
| Bed allocation | Transactional slot lease/bed allocation with server validation |

### Identifier and version reconciliation

- Existing Rails UUID support is established for hospitals, users, roles, memberships, sessions and audit events.
- D4.0 proposes UUIDs for synchronized entities; this does not claim that desktop tables currently use them.
- Existing desktop integer/local identifiers, if present, must be mapped through a server-maintained stable UUID or a verified compatibility key.
- Each aggregate and child row requires a stable UUID or approved immutable mapping.
- `base_version` is an opaque server version token, not a desktop wall-clock timestamp.
- `server_version` advances only on a committed server mutation.
- `acknowledged_at` is the server commit acknowledgement timestamp.
- UTC ISO 8601 timestamps are used in payloads.
- Deletes use tombstones containing hospital, entity type, entity ID, server version and deletion reason.

### Outbox reconciliation

Aggregate and row operations:

- Patient upload should be an aggregate only when the desktop assessment proves parent/child atomicity.
- Until the assessment is available, patient uses a generic aggregate envelope whose `payload` schema remains unresolved.
- Appointment upload may target a stable appointment aggregate.
- Billing, laboratory and prescription operations are deferred.

Dependency ordering:

1. Patient exists before a dependent appointment or consultation.
2. Appointment exists before consultation.
3. Consultation exists before prescription or laboratory order.
4. Stock/payment/invoice operations have entity-specific dependencies established in D4.1.

Batch atomicity:

- An upload batch is transactionally all-or-nothing only for server changes that share one aggregate or explicitly documented batch policy.
- The proposed per-change `acknowledged/conflict/rejected` response supports partial state for an aggregate batch.
- Final atomicity semantics require D4.1 approval.

### Permission reconciliation

Existing synchronization permissions:

- `synchronization.read`
- `synchronization.retry`
- `synchronization.conflict_resolution`

No existing upload-write permission exists. This contract therefore does not grant upload through `synchronization.retry`.

Recommended migration-only option:

- Add `synchronization.upload` to `Authorization::Permissions::CATALOG`.
- Require `synchronization.upload` for the upload endpoint.
- Require `synchronization.read` for pull/status/conflict detail.
- Require `synchronization.conflict_resolution` for conflict resolution.
- Require entity permissions such as `patients.update`, `appointments.update`, `billing.create` for entity-specific mutations.

Introducing `synchronization.upload` requires a Rails permission migration/role-grant decision and is not implemented here.
