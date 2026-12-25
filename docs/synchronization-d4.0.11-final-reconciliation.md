# D4.0.11 Final Desktop-to-Rails Synchronization Contract Review

**Status:** Final evidence-based contract reconciliation. Documentation only. D4.1 implementation is not authorized.

## Evidence verification

Verified the transferred report:

- Path: [synchronization-desktop-cross-check-transfer.md](synchronization-desktop-cross-check-transfer.md)
- Title: D4.0.9 Desktop Schema and D4.1 Contract Cross-Check
- Size: 28,651 bytes
- Line count: 523
- SHA-256: `bd5eafd187a64e17ac059cebb08eca076b08d098a253591f906c44774ad1a65d`

The complete report was read. The transferred report matches every required verification value.

## A. Verified desktop implementation

- The desktop applies forward-only migrations v1-v14 and has 44 application tables.
- Domain and outbox identifiers are UUIDv7 text values.
- Desktop aggregate mutations use integer `version` fields.
- `facility_profile(id=1)` and `device_state(id=1)` are local singleton tables.
- There is no desktop `tenant_id`.
- Local MRN and appointment counters allocate codes independently.
- Patients contain the desktop profile, demographic, allergy, identity and consent fields reviewed in D4.0.
- Patients use `deleted=1` tombstones.
- Providers use `active=0` for deactivation and have no local-user/central-user foreign key.
- Appointments use exact provider/date/start and patient/date/start uniqueness rules.
- Appointment lifecycle states include scheduled, checked-in, in-progress, completed, cancelled and no-show.
- `appointment_history` is append-only and transactionally associated with appointment changes.
- `change_log` is a durable outbox with event ID, batch ID, device epoch, entity ID, event version, schema version, payload SHA-256, retry state and sequence.
- Batch dispatch uses 100 events or 512 KB and claims events with `in_flight`.
- Startup recovery returns orphaned `in_flight` events to pending.
- Payload checksum failure is quarantined as a failed event.
- `sync_conflicts` is durable local conflict evidence but does not implement the proposed server three-version contract.

The desktop has no completed pull/replay implementation and no implemented central base/server projection versions.

## B. Existing Rails implementation

Existing Rails models and migrations cover:

- Hospitals
- Users
- Hospital memberships
- Roles and role permissions
- Auth sessions
- Audit events

Existing synchronization-related state is absent. There are no Rails patient, provider, appointment, facility/device registration, synchronization projection, cursor, receipt or conflict persistence models.

The runtime permission catalog is defined by [authorization/permissions.rb](../backend/app/services/authorization/permissions.rb). It contains `synchronization.read`, `synchronization.retry` and `synchronization.conflict_resolution`, but not `synchronization.upload`.

## C. Proposed contract only

The following remain proposals and are not implemented:

- Central facility/hospital and stable device registry.
- Device activation, revocation, reactivation and reassignment.
- Rails patient/provider/appointment projections.
- Central MRN allocation or reassignment.
- Central appointment slot reservation.
- Three-version upload envelopes.
- Server source sequence, opaque pull cursor and pull replay.
- Idempotency receipt persistence.
- Conflict resolution persistence and authorization workflow.
- `synchronization.upload` and role grants.
- Resnapshot after cursor expiry.

The OpenAPI synchronization document is a draft contract. It contains no implemented routes or runtime behavior.

## D. Missing implementation

- No desktop `base_server_version` or `server_version` fields.
- No desktop field-level patient merge policy.
- No server mapping for `facility_profile` or `device_state`.
- No central MRN namespace or cross-device allocator.
- No central appointment reservation.
- No server acknowledgement version or source sequence storage.
- No pull replay or remote conflict application.
- No approved cross-boundary parent/child replay contract.
- No Rails synchronization projections or persistence.

## E. Cross-check corrections

### Facility and device

The desktop singleton facility and device values remain local:

- `facility_profile(id=1)` maps to an approved server hospital through registration, not by local authority.
- `device_state.device_id` and `device_epoch` map to a server-owned device registration.
- Multiple desktop installations may belong to one hospital.
- Revocation must stop pull and upload and preserve the local outbox.
- Reactivation and reassignment require separate approved server operations.

### Provider

`providers.id` is a stable desktop UUIDv7 and remains the provider identity. `active=0` is deactivation. Provider identity is separate from `local_users` and Rails `User`. An optional provider-to-user mapping may exist only as explicit server evidence and never grants RBAC or membership.

### Patient

The verified patient fields are aggregate snapshot fields, not a proof of Rails storage or merge policy. Sensitive fields require explicit conflict handling. `deleted=1` is a tombstone; no silent merge or resurrection is allowed.

MRN counters are local and unsafe as cross-device authority. Central uniqueness and reassignment remain required.

### Appointment

The verified lifecycle and exact-slot fields can support local offline operation. Cross-device authority requires Rails slot reservation and conflict handling. The appointment and append-only `appointment_history` should commit as one aggregate.

Cancelled, completed and no-show states must retain lifecycle history. `deleted=1` is not a substitute for cancellation.

### Outbox and replay

Desktop `change_log.version` is not `local_version`, `base_server_version` or `server_version`. The three concepts require separate contract fields.

Stable event and batch IDs, payload SHA-256 and retry state are verified desktop behavior. Server acknowledgement requires a separate server-assigned receipt and opaque projection version.

Server pull uses a server source sequence/cursor, not desktop `change_log.seq` or local integer version. The desktop advances a cursor only after durably applying a pull page.

## Final D4.1 blocker table

| Blocker | Current evidence | Recommended safe default | Owner approval? | Blocks D4.1? |
|---|---|---|---|---|
| Exact patient projection | Desktop fields are verified; no Rails patient model exists | Synchronize the verified patient snapshot fields only; keep sensitive fields conflict-safe | Yes | Yes |
| Exact appointment and history projection | Desktop fields/history are verified; no Rails models exist | Synchronize the verified appointment fields and append-only history atomically | Yes | Yes |
| MRN reassignment | Local counter and collision skipping are independent | Central hospital uniqueness check; preserve patient identity; require audited human reconciliation | Yes | Yes |
| Device registration/reactivation/reassignment | Local singleton facility/device state; no central mapping | Server-owned registry, active/revoked state, epoch validation and separate reassignment action | Yes | Yes |
| Provider-to-user mapping | Provider has no local-user/central-user FK | Optional explicit server mapping, no inherited permission or membership | Yes | Yes |
| Upload permission and role grants | Runtime catalog lacks `synchronization.upload`; OpenAPI does not declare it | Add only through an approved migration and grant entity-specific least-privilege access | Yes | Yes |
| Idempotency receipt | Desktop event/batch IDs and retries exist; no Rails receipt exists | Scope by user, hospital, device and canonical hash; receipt replay must be exact | Yes, including retention | Yes |
| Cursor retention | Generic local sync cursors exist; no server source sequence | Retain bounded change history and require explicit resnapshot after expiry | Yes | Yes |
| Conflict UI and resolver authority | Desktop stores local open conflicts; no remote merge workflow | Human review for sensitive fields/lifecycle/MRN; explicit allowlisted resolution only | Yes | Yes |
| Pull/replay contract | Desktop has no completed remote pull/replay | Server source sequence/cursor, durable page apply and snapshot/resnapshot policy | Yes | Yes |
| Three-version payload semantics | Desktop has only local integer versions | Explicit `local_version`, `base_server_version` and `server_version` mappings | Yes | Yes |
| Parent/child replay and rollback | Local aggregate writes exist, but no cross-boundary sync contract | Complete parent plus approved children in one server transaction | Yes | Yes |

## Permission validation

OpenAPI synchronization declarations:

- `synchronization.read`: known in the runtime catalog.
- `synchronization.conflict_resolution`: known in the runtime catalog.
- `synchronization.upload`: not declared and not in the runtime catalog.

Entity permissions in proposal documents are not implementation evidence. No runtime permission or role change is recorded.

## D4.1 readiness

D4.1 is **not ready** and remains blocked.

Already approved D4.0 directions remain unchanged:

- Multiple desktop devices may belong to one hospital.
- The desktop remains offline-first.
- Rails is central hospital and device authority after server acknowledgement.
- Rails coordinates central appointment slots.
- Sensitive patient data is never silently overwritten.
- Local authentication and local RBAC remain independent.
- Audit/access synchronization remains deferred.
