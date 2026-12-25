# D4.0.10 Desktop Evidence and Central Contract Reconciliation

**Status:** Documentation and contract reconciliation only. No synchronization runtime behavior is authorized.

## Desktop evidence source

The requested D4.0.9 report was not present at `/home/shyam/Projects/hospital_management/docs/synchronization-desktop-cross-check.md`, and no copy was found in this repository or the nearby project locations. Its exact report contents must be transferred or supplied.

The reconciliation below therefore uses:

- The D4.0.9 findings explicitly provided in this task.
- The committed [desktop schema assessment](synchronization-schema-assessment.md).
- The existing D4.0 synchronization documents and approved owner scope.

These are verified desktop findings:

- 44 application tables.
- UUIDv7 text identifiers.
- Local integer `version` fields on desktop aggregates.
- Singleton `facility_profile(id=1)` and `device_state(id=1)`.
- Singleton local MRN and appointment counters.
- The patient fields listed by the desktop assessment.
- Exact-slot appointment indexes.
- Append-only `appointment_history`.
- Durable `change_log`/outbox behavior.
- No existing `base_server_version` or `server_version` fields.
- No completed remote pull or replay implementation.

Desktop evidence is not a Rails schema approval. Proposed Rails projections and server fields remain awaiting review.

## Approved architecture

Multiple desktop installations may belong to one hospital and remain independently usable offline. Rails controls:

- Central hospital identity.
- Server-registered device identity and hospital assignment.
- Central patient/provider/appointment acknowledgements after validation.
- Central appointment-slot coordination.
- Central conflict and cursor evidence.
- Synchronization permissions and authorized resolution.

The desktop retains the local facility singleton and local device state as offline context. They map to central identities only through an explicit server registration/mapping process:

```text
Desktop facility_profile(id=1)
  -> server facility mapping
  -> server hospital_id

Desktop device_state.device_id/device_epoch
  -> server device registration
  -> server active/revoked assignment
  -> hospital_id
```

Neither local singleton table becomes a shared central table. `X-Tenant-Id` and a request-body hospital ID remain hints and never establish authority.

Local authentication, local password hashes, recovery codes, local sessions and local RBAC remain independent from Rails synchronization.

## A. Facility and device contract

### Local versus central identity

- `facility_profile(id=1)` is a desktop-local singleton. It has no tenant authority.
- `device_state(id=1)` is desktop-local sync state. It may contain `device_id`, `device_epoch`, sync and revocation halt fields.
- Rails owns the authoritative hospital, active device registration and server epoch/assignment.

### Registration and activation

Status: **Recommended, awaiting approval**.

The desktop authenticates and submits its stable desktop device ID, label, application/device epoch and membership context. Rails verifies the active user membership and creates or activates an explicit device-to-hospital mapping. The result is server-approved; a client may not assign itself to another hospital.

### Revocation

Status: **Recommended, awaiting approval**.

Revocation is server-authoritative. While revoked, the device must not upload or pull. The desktop retains its local outbox and open conflicts. Revocation must reject stale sessions and device epochs.

### Reactivation and reassignment

Status: **Recommended, awaiting approval**.

Reactivation is a separate administrative operation. Reactivation does not silently restore an old assignment or epoch. Hospital reassignment requires an authorized server action, old/new hospital evidence, epoch/reset policy, an explicit resynchronization plan and audit evidence.

### Device epoch

The desktop epoch is a local device generation marker. It is not the Rails server version. Rails may accept, advance or invalidate epochs by server policy. Stale or mismatched epochs fail closed.

## B. Provider contract

### Verified desktop fields

- `id`
- `code`
- `full_name`
- `specialty`
- `phone`
- `active`
- `version`
- `created_at`
- `updated_at`

### Contract

Status: **Recommended; exact Rails projection remains awaiting approval**.

The provider UUIDv7 in `providers.id` remains the stable provider identity. `active=0` means deactivation, not deletion. Historical appointment and clinical references remain stable.

Provider-to-Rails-user mapping is optional and explicit. It does not create membership, a role or a synchronization permission. Central login identity and provider identity remain separate.

## C. Patient contract

### Verified desktop fields

- `id`
- `full_name`
- `phone`
- `date_of_birth`
- `sex`
- `mrn`
- `address`
- `emergency_contact`
- `notes`
- `created_by_user_id`
- `updated_by_user_id`
- `blood_group`
- `allergies`
- `id_type`
- `id_reference`
- `consent_recorded_at`
- `consent_note`
- `version`
- `deleted`
- `created_at`
- `updated_at`

Status: **Verified desktop fields; exact Rails projection and types awaiting approval**.

The patient UUID is the stable aggregate identity. The local `mrn_counters` table is local allocation state, not central authority.

Central MRN handling:

- Verify uniqueness within the server-derived hospital.
- Preserve the original patient UUID and proposed MRN evidence on collision.
- Never silently merge uncertain identities or overwrite an MRN.
- Reassignment requires an explicit audited reconciliation workflow.

Sensitive fields include full name, phone, date of birth, sex, MRN, address, emergency contact, blood group, allergies, identity reference, consent timestamp/note and notes. They require conflict evidence or human resolution, never silent last-write-wins.

`deleted=1` represents a tombstone. The server must not hard-delete the patient or linked records. Restore semantics remain an additional owner decision.

The patient aggregate contains the verified patient header only for D4.1. Any future child relationship must be explicitly approved and atomically applied.

## D. Appointment contract

### Verified desktop fields

- `id`
- `appointment_code`
- `patient_id`
- `provider_id`
- `appointment_date`
- `start_time`
- `start_minute`
- `duration_minutes`
- `timezone`
- `appointment_type`
- `reason`
- `notes`
- `status`
- `cancellation_reason`
- `cancelled_at`
- `version`
- `deleted`
- `created_by_user_id`
- `updated_by_user_id`
- `created_at`
- `updated_at`

Status: **Verified desktop fields; exact Rails projection and lifecycle awaiting approval**.

The appointment and appended `appointment_history` form one lifecycle aggregate:

- Create: validate patient/provider references and reserve the exact provider/date/start/duration slot.
- Offline provisional create: the desktop may remain usable and mark the appointment pending central acknowledgement.
- Reschedule: reserve the new slot atomically and append history.
- Cancel: append a cancellation lifecycle event; do not silently delete.
- No-show/completion: use explicitly mapped desktop lifecycle values and append history.
- Stale or concurrent changes: return conflict evidence rather than silently overwriting cancellation, status or slot state.
- `deleted=1`: lifecycle behavior remains an owner-reviewed fallback; normal operation is cancellation.

The existing exact-slot appointment indexes support central reservation, but exact Rails uniqueness constraints and lifecycle enum mappings remain to be approved.

## E. Version and replay contract

### Three versions

- `local_version`: desktop aggregate integer mutation version, and/or desktop `change_log.version` for the originating event. It has no central authority.
- `base_server_version`: opaque Rails projection version on which the desktop mutation was based. It is `null` for a new server record.
- `server_version`: opaque Rails-assigned projection version returned after acknowledgement or pull.

`change_log.version` does not implement all three values. The desktop must store each conceptual value separately.

### Event and batch identity

The existing outbox provides:

- Stable `event_id`
- `batch_id`
- `entity_type`
- `entity_id`
- `payload_sha256`
- `schema_version`
- `seq`
- Retry/status fields

The stable event ID and batch ID remain the idempotency and replay evidence. Canonical HTTP idempotency must additionally be scoped by hospital, authenticated user and device.

### Server acknowledgement

An acknowledgement must occur only after:

- Permissions and device/epoch/hospital checks pass.
- A complete approved aggregate has committed.
- MRN and slot checks pass where applicable.
- An opaque `server_version` is assigned.

Conflict or rejection must identify the change and leave the desktop state unacknowledged or explicitly resolved.

### Pull cursor

Rails pull changes use an opaque monotonic server transaction cursor. The source sequence is server-generated, not desktop `change_log.seq` or desktop integer `version`.

The desktop advances a pull cursor only after it durably applies a page. A cursor never grants tenant or device authority.

### Parent/child boundaries

Patient and appointment parent/child aggregate changes are atomic. The server must not acknowledge a parent before children and constraints commit. Independent partial acknowledgment is not approved for parent/child state.

### Retry and partial acknowledgement

The desktop limits are 100 events and 512 KB per batch. Retries use the unchanged payload and idempotency key. Server retries replay the original receipt where possible.

For independently addressable operations in an approved mixed batch, per-change status may be acknowledged/conflict/rejected. Parent/child aggregates remain one transaction.

### Resnapshot

When a cursor is expired or unavailable, Rails returns `410 cursor_expired` or an approved equivalent. Rails must provide an explicit bounded resnapshot/reconciliation workflow. It must not silently overwrite local outbox entries or unresolved conflicts.

## D4.0.8 owner decision review

| Decision | Classification |
|---|---|
| Facility/provider/patient/appointment/history initial scope | Already approved |
| Rails hospital authority after acknowledgement | Already approved |
| Three distinct version concepts | Already approved |
| Sensitive patient fields never silently overwritten | Already approved |
| Central MRN uniqueness authority | Already approved |
| Patient/appointment aggregate atomicity | Already approved |
| Appointment history append-only | Already approved |
| Local authentication/RBAC remains local-only | Already approved |
| Audit and deferred clinical domains excluded | Already approved |
| Exact desktop-supported entity fields | Recommended; awaiting exact Rails projection approval |
| Appointment slot/lifecycle mapping | Recommended; awaiting owner approval |
| Central MRN reassignment workflow | Recommended; awaiting explicit owner decision |
| Device registration/activation/revocation/reactivation | Recommended; awaiting owner decision |
| Hospital reassignment policy | Recommended; awaiting owner decision |
| Optional provider-to-user mapping | Recommended; awaiting owner decision |
| `synchronization.upload` plus role grants | Recommended; explicitly not approved |
| Idempotency 30-day receipt retention | Recommended; awaiting owner approval |
| Cursor 30-day retention/resnapshot | Recommended; awaiting owner approval |
| Human conflict-resolution UI and authority | Recommended; awaiting owner approval |

## Permission reconciliation

The OpenAPI document currently declares:

- `synchronization.read`
- `synchronization.conflict_resolution`

The actual Rails runtime catalog, loaded through `Authorization::Permissions::CATALOG`, also contains those two synchronization permissions.

Permission results:

- Known permissions: `synchronization.read`, `synchronization.conflict_resolution`
- Unknown permissions: none among the currently declared synchronization names
- Missing runtime permission: `synchronization.upload`
- Proposed upload permission: absent from OpenAPI upload `x-required-permissions` and absent from the runtime catalog

No hardcoded list is used as proof. The upload endpoint, migration and role grants remain blocked.

## D4.1 status

D4.1 remains blocked until explicit owner approval resolves:

1. Exact Rails patient projection.
2. Exact Rails appointment/history projection and lifecycle.
3. MRN reassignment authority.
4. Device registration/reassignment/reactivation contract.
5. Optional provider-to-user mapping.
6. `synchronization.upload` and minimum role grants.
7. Idempotency and cursor retention/resnapshot periods.
8. Conflict-resolution UI and resolver authority.
