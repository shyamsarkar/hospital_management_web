# D4.1 Synchronization Entity Projections

**Status:** Technical design only. No synchronization endpoint or runtime model is implemented.

This document distinguishes verified desktop fields from proposed Rails projection fields. It does not infer Rails clinical models that do not exist.

## Provider projection

### Existing desktop fields

`providers`:

- `id TEXT PRIMARY KEY`
- `code TEXT`
- `full_name TEXT`
- `specialty TEXT`
- `phone TEXT`
- `active INTEGER`
- `version INTEGER`
- `created_at TEXT`
- `updated_at TEXT`

### Proposed upload/download envelope

Required:

- `provider_id`: desktop UUID
- `code`
- `full_name`
- `specialty`
- `phone`
- `active`
- `local_version`
- `base_server_version`
- `server_version`
- `deleted=false`
- `occurred_at`

`provider_id` is the immutable stable desktop identifier. It is not a Rails login-user identifier.

### Mapping rules

- The Rails projection stores a provider table or an approved projection mapping.
- Provider may optionally map to a Rails `User` UUID.
- A provider mapping does not create membership or grant permission.
- `active=0` is deactivation, not deletion.
- Pull replay preserves historical appointment and clinical references.

### Status

The provider projection is technically proposed, but exact Rails projection and provider-to-user schema require approval.

## Patient projection

### Existing desktop fields

`patients`:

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

The assessment does not establish Rails projection columns for these fields.

### Proposed upload envelope

Required:

- `patient_id`
- `mrn`
- `full_name`
- `phone`
- `date_of_birth`
- `sex`
- `address`
- `emergency_contact`
- `blood_group`
- `allergies`
- `id_type`
- `id_reference`
- `consent_recorded_at`
- `consent_note`
- `created_by_actor_id`
- `updated_by_actor_id`
- `local_version`
- `base_server_version`
- `server_version`
- `deleted`
- `occurred_at`

Exact Rails field types and child relationships remain a D4.1 implementation gate.

### Sensitive fields

Treat the following as conflict-sensitive:

- Full name
- Phone
- Date of birth
- Sex
- MRN
- Address
- Emergency contact
- Blood group
- Allergies
- Government or identity reference
- Consent timestamp/note
- Notes

No sensitive field may use silent last-write-wins.

### Create/update/delete

Create:

- Use `base_server_version: null`.
- Require central MRN allocation or collision reconciliation.
- Require hospital and patient permission validation.

Update:

- Require `base_server_version`.
- Compare server projection state before applying.
- Sensitive identity/allergy/consent conflicts return conflict evidence.

Delete:

- Use `deleted=true`.
- Create a server tombstone.
- Do not hard-delete the patient or linked records.
- Never silently merge or resurrect a deleted record.

### MRN collision policy

Desktop MRN counters are local and not authoritative.

The server must:

1. Check MRN uniqueness inside the hospital.
2. Detect a collision before writing.
3. Preserve the original patient UUID and original MRN evidence.
4. Return a deterministic collision/conflict result.
5. Reconcile or reallocate through an explicit audited workflow.
6. Never change the patient's identity silently.

## Appointment projection

### Existing desktop fields

`appointments`:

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

### Existing history fields

`appointment_history`:

- `id`
- `appointment_id`
- `action`
- status/date/time before/after fields
- `note`
- `actor_user_id`
- `actor_role`
- `occurred_at`

### Proposed upload envelope

Required appointment fields:

- `appointment_id`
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
- `local_version`
- `base_server_version`
- `server_version`
- `deleted`
- `occurred_at`

History is uploaded as append-only events with:

- `history_id`
- `appointment_id`
- `action`
- before/after state
- `note`
- actor and role mapping
- `occurred_at`

### Lifecycle behavior

Create:

- Validate patient and provider mappings.
- Reserve exact provider/date/start/duration slot atomically.
- Create append-only history in the same aggregate transaction.

Reschedule:

- Validate old and new versions.
- Revalidate the new slot.
- Preserve old slot and append a history event.

Cancel:

- Use a lifecycle transition, not deletion.
- Preserve cancellation reason/time.
- Append history.

Update:

- Require `base_server_version`.
- Return conflict for stale status or slot state.
- Never silently overwrite a concurrent cancellation/reschedule.

Delete:

- `deleted=true` is allowed only if the desktop lifecycle contract defines it; cancel remains the normal operation.

## Child and aggregate policy

Patient and appointment parent/child changes must be atomic:

- No patient header acknowledgement before required patient fields are applied.
- No appointment history acknowledgement before appointment state commit.
- Failure rolls back the complete approved aggregate.
- Retry uses unchanged payload and idempotency key.

## Deferred entities

Do not include consultation, prescription, laboratory, pharmacy, dispensing, billing, payment, admission, bed or transfer projections in D4.1 runtime design. Their exact Rails and conflict contracts remain outside this milestone.

## D4.0.10 reconciliation

The D4.0.9 desktop cross-check report was unavailable on this computer. The reconciled evidence in [D4.0.10 Reconciliation](synchronization-d4.0.10-reconciliation.md) uses only explicitly supplied D4.0.9 findings and the existing desktop schema assessment.

Status labels:

- **APPROVED:** initial scope, local-version/base-server/server-version separation, sensitive-patient safety, MRN central authority, aggregate atomicity and append-only appointment history.
- **RECOMMENDED:** exact field envelopes and provider mapping, subject to Rails projection approval.
- **AWAITING APPROVAL:** patient and appointment exact schemas, MRN reassignment, provider mapping and conflict authority.

The desktop UUIDv7 text IDs, local integer versions and `change_log` event/batch fields remain desktop evidence. No Rails patient/provider/appointment clinical models exist yet.

## D4.0.11 final reconciliation

The complete D4.0.9 report is verified at [synchronization-desktop-cross-check-transfer.md](synchronization-desktop-cross-check-transfer.md). It confirms:

- 44 application tables and UUIDv7 local IDs.
- Local integer aggregate versions rather than three server versions.
- Local-only MRN and appointment counters.
- Exact local appointment-slot indexes.
- Append-only appointment history.
- Durable event/batch outbox behavior.
- No central facility/device mapping or pull/replay implementation.

These findings make patient/appointment projection approval, MRN collision policy, central slot authority and replay contract explicit D4.1 blockers. The final reconciliation is [D4.0.11 Final Reconciliation](synchronization-d4.0.11-final-reconciliation.md). D4.1 is not ready.
