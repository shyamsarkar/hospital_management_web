# D4.1 Device Registration and Facility Mapping

**Status:** D4.1.1 implementation contract based on the owner-approved D4.1 proposal. Facilities are server-provisioned; this milestone does not add client facility provisioning or reassignment.

## D4.1.1 model and API contract

This is the Rails-side registration foundation only. It does not add synchronization upload, pull, conflict resolution or clinical projections.

### Data model

- `facilities`: server-issued UUID, `hospital_id`, display name, active/inactive state and timestamps. A facility belongs to exactly one hospital. Facility records are provisioned only by an authorized server-side facility-management workflow; this milestone adds no client create/update endpoint.
- `devices`: server-issued UUID, globally unique desktop `client_device_id` UUID, required `hospital_id`, optional server `facility_id`, label, platform, application version, server-owned positive `device_epoch`, status (`pending_activation`, `active`, `revoked`), lifecycle timestamps and timestamps.
- The database enforces hospital ownership, facility/hospital consistency, unique client device identity, valid state/epoch constraints and forced hospital-scoped RLS. Device assignment to a hospital is immutable in this milestone.
- A nullable facility association is accepted for hospital-only installations. If supplied, it must identify an active, pre-provisioned facility in the selected hospital. The client cannot create a facility or assert a hospital assignment.
- `device_epoch` is assigned by Rails, begins at 1 and is not accepted from the registration body. Reactivation and reassignment are not implemented here.
- Audit events record registration, activation and revocation inside the same transaction as each state change. They include actor, hospital, device IDs and state transition only; no bearer token or request body is recorded.

### Endpoints

| Method and path | Permission | Behavior |
|---|---|---|
| `POST /api/v1/devices` | `devices.register` | Authenticated active hospital member registers a UUID desktop identity using a validated `X-Tenant-Id` context hint. New device is `pending_activation`, epoch 1. Optional `facility_id` must already exist and belong to that hospital. |
| `PATCH /api/v1/devices/{device_id}/activate` | `devices.update` | Activates a pending device once. Repeating activation is idempotent; revoked devices cannot be reactivated by this endpoint. |
| `PATCH /api/v1/devices/{device_id}/revoke` | `devices.revoke` | Revokes a pending or active device. Repeated revocation is idempotent. Revocation is terminal in this milestone. |

No endpoint accepts `hospital_id` in its body. The selected hospital comes from `X-Tenant-Id` (or the authenticated session's selected hospital), then Rails verifies active membership and the operation permission before entering that hospital's RLS context. Global super-admin status does not replace the required active membership for these hospital-scoped operations.

Duplicate registration for the same client UUID in the same hospital returns the existing mapping without changing assignment, epoch or lifecycle state. A revoked identity returns a conflict and is not silently reactivated. Reuse of that client UUID in another hospital returns a non-disclosing not-found response. A database unique constraint arbitrates concurrent duplicate registrations.

Responses expose the contract's server `device_id`, client device ID, assigned hospital/facility IDs, server epoch and lifecycle state. They do not expose internal actor IDs, credentials or session tokens. Invalid payloads return 422, missing/invalid authentication returns 401, denied membership/permission returns 403, cross-hospital or unknown resource IDs return 404, and invalid lifecycle/duplicate-revoked requests return 409.

No synchronization transport endpoint exists in this milestone. A server-side device access guard validates server device ID, hospital and epoch and fails closed for pending/revoked devices; future upload/pull controllers must call it before processing requests.

## Device identity

The server and desktop identities are separate:

- Desktop `device_state.device_id` is preserved as the source `client_device_id`.
- Rails issues a separate server `device_id`; their values are never assumed equal.
- Rails assigns `device_epoch` and owns hospital/facility association and lifecycle state.
- Device label, normalized platform, and application version are registration metadata.
- This milestone does not add last-seen tracking or synchronization transport.

The local device identity does not establish hospital authority. Local authentication
and RBAC remain independent; every server operation still requires an authenticated
session, active hospital membership, and its Rails permission.

## Registration

Implemented registration lifecycle:

1. The desktop authenticates with its existing bearer session and submits its stable
   source device UUID, label, platform, application version, and optional facility ID.
2. Rails treats `X-Tenant-Id` only as a context hint, verifies active membership and
   `devices.register`, and rejects hospital identity in the request body.
3. If supplied, the facility must already exist, be active, and belong to the selected
   hospital. Database constraints enforce the hospital association; activation and
   future device access fail closed if the facility is inactive.
4. Rails assigns a distinct server device UUID, server epoch 1, and
   `pending_activation` state, then records the audit event in the same transaction.
5. An authorized `devices.update` operation activates the mapping; `devices.revoke`
   revokes it. Both state changes and their audit records are transactionally atomic.

No client request may assign itself to an arbitrary hospital, create a facility,
assert a server epoch, or set a device lifecycle state. Unknown request-body
properties are rejected.

An identical duplicate registration in the same hospital returns the existing mapping
unchanged. A conflicting facility assignment or revoked identity returns 409. Reuse
of a desktop UUID already registered to another hospital returns a non-disclosing 404.
The unique database constraint arbitrates concurrent registration attempts.

## Hospital assignment

The server stores:

- Server `device_id` and source `client_device_id`
- `hospital_id`
- Optional pre-provisioned `facility_id`
- `pending_activation`, `active`, or `revoked` state
- Server-owned `device_epoch`

`facility_profile(id=1)` remains a local singleton. It cannot establish tenant
authority. Facility provisioning and device reassignment are not part of this
milestone.

Future synchronization requests must verify:

- Active bearer session and active user membership
- Active device assignment in the server-selected hospital
- Required dedicated synchronization permission and current server epoch

No synchronization upload or pull endpoint exists in this milestone.

## Revocation

Revocation:

- Is server-authoritative.
- Prevents future synchronization operations from using the revoked mapping.
- Is rejected by the server-side access guard.
- Preserves the local outbox.
- Writes an audit event atomically with the state transition.

Reactivation is not implemented. Revocation is terminal in this milestone; a future
recovery workflow requires separate policy and implementation approval.

## Hospital reassignment

Hospital reassignment is prohibited in this milestone and cannot be requested in
registration, login, or device lifecycle payloads. A future reassignment workflow
requires explicit old/new hospital authorization, epoch policy, local-data recovery
policy, and an audit event.

## Credential boundary

The approved design requires the desktop to store only its opaque bearer session token
in secure OS storage and never in SQLite or application logs. Rails stores token
digests, not raw token values. D4.1.1 issues no separate device secret: the registered
device UUID is an identifier, not a credential. The desktop repository was not
modified or revalidated in this milestone. Production requires HTTPS; no desktop
credential grants direct PostgreSQL access.

## Cross-hospital prevention

A device cannot use `X-Tenant-Id` or body `hospital_id` to switch hospitals.

For the implemented device operations, Rails verifies:

- Active membership in the selected hospital
- Operation-specific permission
- Active hospital status
- Device visibility within the selected hospital's forced RLS context

Unknown device/facility IDs and cross-hospital device identity reuse return a
non-disclosing 404. Missing membership or permission returns 403.

## D4.0.10 reconciliation

See [D4.0.10 Reconciliation](synchronization-d4.0.10-reconciliation.md).

The desktop's `facility_profile(id=1)` and `device_state(id=1)` are local singleton tables. They can map to server-owned hospital and device identities, but they do not become central shared tables and do not establish tenant authority.

Multiple desktop installations remain supported. Revocation, epoch mismatch and reassignment are server-authoritative fail-closed conditions; offline outbox state is preserved and may not be uploaded or pulled until the server permits reactivation.

The owner-approved D4.1 proposal authorizes the bounded D4.1.1 foundation. Device
activation, revocation, source/server identity mapping, and server-owned epoch
behavior are implemented for this milestone. Reassignment and reactivation remain
out of scope.

## D4.0.11 desktop evidence

The transferred D4.0.9 report verifies that `facility_profile(id=1)` and `device_state(id=1)` are local singleton integer state. Neither has a tenant/facility foreign key, and `device_state.device_id` is nullable text. The desktop also has `revoked_halted` and `stale_epoch_halted` flags but no server-owned device registry.

Therefore:

- Central device identity and hospital assignment remain missing implementation.
- Revocation preserves pending outbox events and must stop upload/pull.
- Reactivation and reassignment require separate owner-approved server operations.
- The final evidence reconciliation is [D4.0.11 Final Reconciliation](synchronization-d4.0.11-final-reconciliation.md).
