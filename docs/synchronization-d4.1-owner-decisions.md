# D4.1 Owner Decision Pack

**Status:** Owner decision pack for the remaining D4.1 technical gates.  
**Scope:** Documentation and review only. No D4.1 route, model, migration, permission, database or runtime behavior is authorized by this document.

This pack applies the owner-approved D4.0 scope: facility/device mapping, provider, patient, appointment and append-only appointment-history synchronization. Consultations, prescriptions, laboratory, pharmacy, billing, IPD/beds and audit synchronization remain outside D4.1.

## Decision summary

| Gate | Recommended default | Blocks D4.1? |
|---|---|---|
| Patient projection and sensitive fields | Synchronize the verified desktop patient fields; never silently merge sensitive fields | Yes |
| Appointment projection and lifecycle | Synchronize the verified appointment and history fields; append history and use a server slot transaction | Yes |
| Central MRN collision/reassignment | Central reconcile/reallocate; preserve patient identity and require an audited human decision | Yes |
| Device lifecycle | Server-owned registration, assignment, active/revoked state and epoch; fail closed | Yes |
| Provider-to-user mapping | Optional, explicit and separate; provider identity never grants login or RBAC authority | Yes |
| Upload permission/grants | Add `synchronization.upload` plus entity-specific permission only after an approved migration | Yes |
| Idempotency retention | 30-day receipt retention is a recommended default; owner approval required | Yes |
| Cursor retention/resnapshot | 30-day bounded cursor retention with explicit resnapshot after expiry; owner approval required | Yes |
| Conflict resolution | Human-review only for sensitive clinical or lifecycle conflicts; retain open conflicts; never silently discard | Yes |

## A. Patient projection and sensitive-field handling

### What it means

The desktop patient record is synchronized between the offline desktop and Rails. Sensitive fields include demographics, MRN, identity, allergy, emergency contact and consent.

### Why it is necessary

The desktop assessment verifies these patient fields: `id`, `full_name`, `phone`, `date_of_birth`, `sex`, `mrn`, `address`, `emergency_contact`, `notes`, `created_by_user_id`, `updated_by_user_id`, `blood_group`, `allergies`, `id_type`, `id_reference`, `consent_recorded_at`, `consent_note`, `version`, `deleted`, `created_at` and `updated_at`.

Rails currently has no patient, provider or appointment clinical model. The exact Rails projection types and storage therefore require a separate implementation design.

### Recommended default

- Use the desktop `id` as the stable patient UUIDv7 until Rails explicitly approves a separate mapping.
- Synchronize only the desktop fields listed above. Do not add unverified aliases or synthesized clinical fields.
- Treat `full_name`, `phone`, `date_of_birth`, `sex`, `mrn`, `address`, `emergency_contact`, `blood_group`, `allergies`, `id_type`, `id_reference`, `consent_recorded_at`, `consent_note` and `notes` as conflict-sensitive.
- Preserve `deleted=1` as a server tombstone. Do not hard-delete or resurrect silently.
- Never merge uncertain identities. Never use last-write-wins for sensitive fields.

Actor IDs from `created_by_user_id` and `updated_by_user_id` are desktop local identities. They may be retained as redacted audit evidence only after an explicit provider/local-user mapping decision.

### What happens

The desktop and Rails can exchange a complete verified patient snapshot. A conflicting sensitive field creates an open conflict rather than a silent overwrite.

### Risk or trade-off

This is safer but requires more human review and leaves some offline edits pending until resolution.

**Status:** Technically recommended; implementation details require owner approval. **Blocks D4.1: Yes.**

## B. Appointment projection and lifecycle

### What it means

An appointment includes the appointment row and its append-only history. The server must protect the provider/time slot.

### Why it is necessary

The desktop assessment verifies:

- Appointment fields: `id`, `appointment_code`, `patient_id`, `provider_id`, `appointment_date`, `start_time`, `start_minute`, `duration_minutes`, `timezone`, `appointment_type`, `reason`, `notes`, `status`, `cancellation_reason`, `cancelled_at`, `version`, `deleted`, `created_by_user_id`, `updated_by_user_id`, `created_at`, `updated_at`.
- History fields: `id`, `appointment_id`, `action`, status/date/time before-and-after fields, `note`, `actor_user_id`, `actor_role`, `occurred_at`.

The exact slot-uniqueness constraint and lifecycle transition rules are not yet implemented in Rails.

### Recommended default

- Synchronize those verified appointment fields and append-only history fields only.
- Apply the parent appointment and complete history in one PostgreSQL transaction.
- Reserve or validate `provider_id`, `appointment_date`, `start_minute` and `duration_minutes` atomically.
- Use create, reschedule, cancel and status-transition rules. Do not treat a normal cancel as a hard delete.
- Preserve history even after cancellation or reschedule.
- Reject stale `base_server_version` changes or create an explicit conflict.

### What happens

Two devices cannot quietly allocate the same provider slot. Conflicting or stale lifecycle changes remain visible and require explicit resolution.

### Risk or trade-off

Slot checks may temporarily delay offline work or reject a stale booking, but this prevents double booking and silently reversed cancellations.

**Status:** Technically recommended; exact lifecycle approval required. **Blocks D4.1: Yes.**

## C. Central MRN collision and reassignment

### What it means

The desktop can allocate an MRN locally. Rails must decide whether that MRN belongs safely to the patient and whether reassignment is necessary.

### Why it is necessary

Independent desktop `mrn_counters` can produce the same MRN. A locally assumed MRN is not patient identity or tenant authority.

### Recommended default

- Rails owns the authoritative uniqueness check inside the hospital.
- Preserve the desktop patient UUID and evidence of the original MRN.
- On collision, create an open conflict or deterministic rejected result; do not silently change the MRN or merge patients.
- Reassignment requires an authorized, reviewed, audited human workflow that records old MRN, new MRN, patient ID and resolver.
- Never merge two patient IDs automatically when identity is uncertain.

### What happens

The local patient remains intact. The server reports the collision and waits for reconciliation or reassignment.

### Risk or trade-off

Offline registrations may remain unresolved until a reviewer acts. Automatic reassignment would be faster but unsafe.

**Status:** Technically recommended; reassignment UI and authority require owner approval. **Blocks D4.1: Yes.**

## D. Device registration, activation, revocation and reactivation

### What it means

Rails explicitly knows which desktop device belongs to which hospital and whether it may upload or pull.

### Why it is necessary

The desktop is a local singleton facility profile and may contain a stable `device_id` and `device_epoch`. Neither establishes central hospital authority.

### Recommended default

- Use a server-owned device registry with stable `device_id`, user/owner, hospital assignment, facility profile mapping, registration state, `device_epoch`, label/platform/version, last-seen time and revoked state.
- Registration requires an authenticated session and active hospital membership.
- The server derives and verifies the hospital; body `hospital_id` and `X-Tenant-Id` are hints, never authority.
- Revocation is server-authoritative and stops both upload and pull immediately.
- Reactivation is a separate administrative action. It must be audited and must not silently reuse an unsafe old epoch or assignment.
- Hospital reassignment requires a separate approved admin action, old/new hospital evidence, epoch change and resync/disclosure policy.

### What happens

Registered devices work while active. Revoked devices retain a local outbox but receive no server acknowledgement or pull. Reactivation does not restore stale authority by default.

### Risk or trade-off

Device administration adds setup and epoch-management work. It prevents cross-hospital access and stale or stolen clients from continuing.

**Status:** Technically recommended; exact contract and MFA/confirmation policy require owner approval. **Blocks D4.1: Yes.**

## E. Optional provider-to-user mapping

### What it means

A desktop provider or clinician may be associated with a Rails login user, but the association is optional.

### Why it is necessary

The desktop `providers` table is a clinical provider directory. Rails `User` is an authenticated identity. The desktop also has independent local users and RBAC. Provider identity must not imply login or permission.

### Recommended default

- Synchronize the verified provider fields: `id`, `code`, `full_name`, `specialty`, `phone`, `active`, `version`, `created_at`, `updated_at`.
- Keep the desktop provider UUID stable.
- Store an optional provider-to-Rails-user mapping only where explicitly confirmed.
- The mapping does not create membership or permission grants.
- Synchronize `active=0` as deactivation, preserving historical provider references.

### What happens

Providers can synchronize even without a login account. Login identity and membership continue to control central authorization.

### Risk or trade-off

Incorrect association could attribute actions or imply authority. The mapping therefore requires explicit review and membership checks.

**Status:** Technically recommended; schema and mapping approval required. **Blocks D4.1: Yes.**

## F. Synchronization upload permission and minimum role grants

### What it means

Before a desktop can upload, Rails should identify a specific synchronization permission and require that entity operations are also allowed.

### Why it is necessary

Actual Rails runtime validation is authoritative: `Authorization::Permissions::CATALOG` defines permissions. Today it contains:

- `synchronization.read`
- `synchronization.retry`
- `synchronization.conflict_resolution`

It does not contain `synchronization.upload`.

### Permission validation result

- **Known and declared:** `synchronization.read`, `synchronization.conflict_resolution`.
- **Unknown:** none of those OpenAPI permission names is unknown.
- **Missing/absent:** `synchronization.upload` is not declared by the OpenAPI upload operation and is not in the runtime catalog.
- **Not proof:** entity permissions in existing docs are proposals, not runtime synchronization grants.

### Recommended default

- Approve an explicit permission migration that adds `synchronization.upload`.
- Require `synchronization.upload` for upload.
- Require `synchronization.read` for pull, status and conflict detail.
- Require `synchronization.conflict_resolution` plus the applicable entity permission for resolution.
- Require entity permissions such as `patients.create/update/archive`, `appointments.create/update/cancel` or future provider-specific permission for the matching operation.
- Make role grants hospital-specific and no broader than the actual operator workflow.
- Minimum grants must be owner-approved; do not infer that `synchronization.retry` grants upload.

### What happens

The upload endpoint remains blocked until migration and role grants are approved. Current runtime code continues to fail closed for unknown `synchronization.upload`.

### Risk or trade-off

Adding upload permissions before role and migration review can create either unauthorized writes or unintended broad roles. Least-privilege grants require explicit testing.

**Status:** Awaiting explicit owner and migration approval. **Blocks D4.1: Yes.**

## G. Idempotency receipt retention

### What it means

Rails records the result of an upload or conflict-resolution request so retries are safe.

### Why it is necessary

Network retries and repeated desktop batches must not apply the same change twice.

### Recommended default

- Scope receipts by authenticated user, server-derived hospital, active device and canonical request SHA-256.
- Store receipt UUID, canonical idempotency key/hash, original status/results, processing state, received/completed timestamps and expiry.
- A reused key with a different canonical request must return `idempotency_key_reused`.
- Retain receipts for **30 days** as a technical recommendation, owner approval required.

### What happens

Same-device retries replay the original accepted/conflict result instead of reapplying data. Requests outside the same scope cannot reuse a key. Older receipts allow an explicit resubmit rather than silent replay.

### Risk or trade-off

30 days adds storage and cleanup operations. Shorter retention risks unsafe retries after an offline outage; longer retention increases database cost.

**Status:** Retention period is recommended, not approved. **Blocks D4.1: Yes.**

## H. Cursor retention and long-offline resnapshot

### What it means

A desktop remembers an opaque server cursor and asks Rails for later changes. If the history window is too old, it may need a bounded full resnapshot.

### Why it is necessary

No fixed 24-hour cursor policy is justified. A 30-day offline period must not silently lose changes.

### Recommended default

- Keep cursors opaque and advance them only after the desktop durably commits a pull page.
- Retain sufficient server change history for **30 days** as a recommended default, owner approval required.
- If the cursor is older or unavailable, return `410 cursor_expired` and perform an explicit bounded resnapshot/reconciliation rather than replay guesswork.
- Reconciliation must preserve local history and open conflicts instead of overwriting the desktop.
- A cursor never authorizes a hospital or device; membership and device checks happen on every request.

### What happens

A reconnect within the window continues incrementally. A stale client receives resnapshot instructions and must rebuild after a controlled boundary.

### Risk or trade-off

30-day retention uses server storage and resnapshot may use substantial bandwidth. Never silently discard a local outbox or unresolved conflict.

**Status:** Retention period is recommended, not approved. **Blocks D4.1: Yes.**

## I. Conflict-resolution workflow and authorization

### What it means

When desktop and server state disagree, Rails records both sides and requires an explicit resolution rather than merging arbitrarily.

### Why it is necessary

Sensitive patient fields, appointment cancellation/rescheduling, MRNs and aggregate/child relationships cannot be silently merged.

### Recommended default

- Create an open conflict with stable ID, entity type/ID, local/base/server versions, server value, client value, reason and status.
- Use human review for sensitive patient fields, MRN identity, and cancellation/reschedule/lifecycle decisions.
- Permit only:
  - `accept_server`
  - `accept_client`
  - `merge` of a reviewed, allowlisted value set
- A resolver must have `synchronization.conflict_resolution`, the applicable entity permission, active membership and the server-derived hospital.
- Resolution must be atomic, audited, idempotent and preserve append-only history.
- A resolution for a sensitive field must state the retained values or reviewed merged fields. It must never be a blanket rewrite.
- Open conflicts remain open; stale or unknown resolutions are rejected.

### What happens

Unresolved conflicts remain visible and cannot be silently discarded. The desktop advances only after an accepted resolution is durably acknowledged.

### Risk or trade-off

Human review is slower and may require a local UI/portal workflow, but it is the only safe default for uncertain clinical identity and sensitive data.

**Status:** Technically recommended; UI and authority rules require owner approval. **Blocks D4.1: Yes.**

## Existing D4.0 owner-approved defaults

The following remain approved and are not reopened by this pack:

- Rails is the hospital tenant and synchronization authority after server acknowledgement.
- Facility/device mapping and providers/patients/appointments/history are initial D4.1 scope.
- Desktop `local_version`, acknowledged base server version and opaque server version remain distinct.
- Desktop `device_state` and facility profile do not establish hospital authority.
- Sensitive patient conflicts are never silently overwritten.
- Central MRN allocation/reconciliation is required.
- Patient and appointment parent/child aggregate updates are atomic.
- Appointment history is append-only.
- Local authentication, users, sessions, recovery codes and RBAC remain local-only.
- Audit/access synchronization and deferred clinical domains remain excluded.

## D4.0.11 evidence review

The verified D4.0.9 report confirms:

- Patient, provider and appointment desktop fields exist.
- MRN and appointment counters are local-only.
- Appointment slots are protected only in the local SQLite database.
- `change_log.version` is not `base_server_version` or `server_version`.
- `sync_conflicts` is local evidence, not a central three-version or remote-merge workflow.
- The desktop preserves an outbox, but no pull/replay implementation exists.

No D4.0.8 recommended default is upgraded to owner approval by this report. Exact projections, MRN reassignment, device lifecycle, provider mapping, upload permission/role grants, retention and conflict authority remain awaiting explicit owner decisions. The final reconciliation is [D4.0.11 Final Reconciliation](synchronization-d4.0.11-final-reconciliation.md).
