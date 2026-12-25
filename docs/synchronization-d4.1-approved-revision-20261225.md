# D4.1 Final Owner Approval Proposal

**Status:** Awaiting explicit owner approval. This document does not approve or implement D4.1. All added decisions and staged gates below remain proposed.

## Purpose

This is the owner-facing proposal for the remaining synchronization decisions. It uses one safe technical default for each item so the team does not need to choose low-level alternatives.

Approving this proposal would authorize engineering to design and implement the D4.1 synchronization vertical slice. It would not authorize implementation of deferred clinical, audit or financial synchronization domains.

## Already approved direction

The following direction is already approved and is not reopened:

- Multiple desktop installations may belong to one hospital.
- Each desktop remains usable offline.
- Rails is the central authority for hospital and device identity after acknowledgement.
- Rails coordinates central appointment slots.
- Sensitive patient data is never silently overwritten.
- Local desktop authentication and local RBAC remain independent from central synchronization.
- Audit and access synchronization remain deferred.
- The initial synchronized scope is facility/device mapping, providers, patients, appointments and append-only appointment history.

## 1. Patient fields and conflict behavior

**Issue:** The desktop has a single patient record containing identity, contact, demographics, allergy, consent and tombstone fields. Rails needs to know exactly which fields to store and how conflicting edits are handled.

**Verified desktop fields:**

`id`, `full_name`, `phone`, `date_of_birth`, `sex`, `mrn`, `address`, `emergency_contact`, `notes`, `created_by_user_id`, `updated_by_user_id`, `blood_group`, `allergies`, `id_type`, `id_reference`, `consent_recorded_at`, `consent_note`, `version`, `deleted`, `created_at`, `updated_at`.

**Risk if no decision:** A concurrent update could overwrite allergies, consent, identity or demographic data and potentially cause clinical harm or incorrect identity.

**Recommended default:** Synchronize exactly the verified fields above. Preserve desktop UUIDs. Treat demographics, MRN, identity, allergy, consent and notes as conflict-sensitive. Never silently merge uncertain patient identities or use last-write-wins for these fields. Preserve `deleted=1` as a tombstone.

**Why this is safe:** It avoids inventing or expanding clinical fields and prevents accidental loss of sensitive or identity-bearing data.

**Blocks D4.1:** Yes.

**Approval authorizes:** The reviewed patient projection field set, non-destructive tombstone behavior and explicit conflict handling for sensitive fields.

## 2. Appointment fields, lifecycle and history

**Issue:** The desktop appointment record has lifecycle states and exact slot fields. Two desktops must not independently book the same provider/time slot.

**Verified desktop fields:** `id`, `appointment_code`, `patient_id`, `provider_id`, `appointment_date`, `start_time`, `start_minute`, `duration_minutes`, `timezone`, `appointment_type`, `reason`, `notes`, `status`, `cancellation_reason`, `cancelled_at`, `version`, `deleted`, `created_by_user_id`, `updated_by_user_id`, `created_at`, `updated_at`.

**Verified lifecycle/history:** Created, rescheduled, status changed, updated and cancelled history is append-only.

**Risk if no decision:** Two devices could book the same slot, or stale edits could reverse cancellation/rescheduling.

**Recommended default:** Synchronize exactly the verified appointment fields and append-only history fields. An appointment created offline remains pending central confirmation; local creation is not slot acceptance. Rails is authoritative for slot acceptance. A rejected slot creates a visible conflict and preserves the local appointment and pending change for explicit reconciliation. Rails must transactionally reject overlapping appointments for the same provider; exact start-time uniqueness alone is insufficient because appointments can have different start times and durations. Cancellations and no-shows remain lifecycle events; they are not hard deletion. Parent appointment and its history commit together.

**Why this is safe:** It preserves history and makes centrally shared booking authority explicit without changing the desktop lifecycle.

**Blocks D4.1:** Yes.

**Approval authorizes:** The reviewed appointment projection, lifecycle mapping, transactional overlap enforcement, offline-pending behavior and visible rejected-slot conflicts.

## 3. Central MRN allocation and reassignment

**Issue:** Each desktop has a local MRN counter. Separate desktops can allocate the same human-readable MRN.

**Risk if no decision:** The server may receive duplicate MRNs or might merge or rename a patient to force uniqueness.

**Recommended default:** Rails checks MRN uniqueness inside the hospital. It preserves the original desktop patient UUID and the original MRN evidence on collision. It does not merge uncertain patients or silently change an MRN. Any reassignment requires an audited human decision that records the old MRN, new MRN, patient and reviewer.

**Why this is safe:** Patient identity stays intact and every reassignment is visible and reversible or reviewable.

**Blocks D4.1:** Yes.

**Approval authorizes:** Central collision detection and the audited reassignment workflow.

## 4. Device registration, activation, revocation and reactivation

**Issue:** Desktop facility and device tables are local singletons. They do not establish which hospital or server device the desktop represents.

**Risk if no decision:** A device could use a body hospital value or tenant hint without valid server authority.

**Recommended default:** Rails maintains a server-owned device registry. Registration requires authenticated membership. The server owns activation, hospital assignment, epoch and revocation. Revocation immediately stops upload and pull while preserving the desktop outbox. Reactivation and reassignment are separate authorized operations that require a new or reset epoch policy and audit evidence.

**Why this is safe:** The desktop remains offline-first, but Rails controls the hospital and fail-closes revoked or reassigned devices.

**Blocks D4.1:** Yes.

**Approval authorizes:** Device registration, activation, revocation, reactivation, epoch validation and hospital reassignment policy.

## 5. Provider-to-login-user mapping

**Issue:** Providers are clinical staff records. Rails users are login identities. The desktop providers table has no relationship to local users or central members.

**Risk if no decision:** An accidental join could grant permissions or attribute actions to the wrong person.

**Recommended default:** Synchronize provider UUID, code, name, specialty, phone and active state. Preserve desktop user IDs used for `created_by_user_id`/`updated_by_user_id` attribution as source identifiers, with their source context; never assume a desktop user ID equals a Rails user ID. Any mapping to a Rails identity must be explicit and separately reviewed. Provider identity and login identity remain separate. Provider-to-Rails-user mapping is optional and explicit. It never creates membership or grants role/permission.

**Why this is safe:** Clinical provider identity and login/RBAC identity remain separate.

**Blocks D4.1:** Yes.

**Approval authorizes:** Source-ID attribution semantics, optional explicit provider-to-user mapping and active/deactivated provider synchronization.

## 6. synchronization.upload permission and role grants

**Issue:** Reinspection of the actual Rails runtime catalog in [permissions.rb](../backend/app/services/authorization/permissions.rb) confirms `synchronization.read`, `synchronization.retry` and `synchronization.conflict_resolution`; `synchronization.upload` is absent.

**Risk if no decision:** Upload cannot be safely authorized and `synchronization.retry` must not be assumed to grant writes.

**Recommended default:** Do not treat `synchronization.retry` as upload permission. Define and approve the intended retry operation separately; retry authority alone never authorizes upload. Add `synchronization.upload` only through a separately approved migration. Require it for upload, `synchronization.read` for pull/status, and `synchronization.conflict_resolution` plus the applicable entity permission for resolution. Grant minimum role access at hospital scope.

**Why this is safe:** It separates synchronization transport permission from clinical entity operations and avoids broad reuse of retry authority.

**Blocks D4.1:** Yes.

**Approval authorizes:** The permission contract, any separately approved permission migration and minimum role grants. This proposal itself does not authorize a migration or grant.

## 7. Idempotency receipt retention

**Issue:** The desktop may retry a batch or request after a timeout. Rails must prove whether the same request was already accepted.

**Risk if no decision:** A retry could apply a patient or appointment twice or replay the wrong hospital/device result.

**Recommended default:** Keep an idempotency receipt for an initial 30 days, scoped to authenticated user, hospital, active device and canonical request hash. Within retention, the same canonical retry returns the original result; mismatched key reuse is rejected. For a retry after receipt expiry, do not blindly replay it: pause that batch and reconcile stable event/aggregate identifiers and versions against central state. If prior acceptance is verifiable, return its verified outcome; if it is not accepted, allow only the unchanged operation through normal authentication, authorization, idempotency and version checks. If its outcome is ambiguous, preserve it as a visible conflict for review.

**Why this is safe:** It bounds routine receipt storage while the explicit reconciliation path handles older retries without blind replay.

**Blocks D4.1:** Yes.

**Approval authorizes:** Receipt storage, the initial 30-day retention, cleanup and the documented older-retry recovery behavior.

## 8. Cursor retention and expired-cursor recovery

**Issue:** A desktop may be offline beyond the server change-history window.

**Risk if no decision:** It could miss changes or receive a cursor it cannot safely interpret.

**Recommended default:** Keep pull history for an initial 30 days. An expired or unknown cursor returns `410 cursor_expired` and requires an explicit bounded resnapshot. Preserve the local outbox and all unresolved conflicts. Apply the snapshot to server-confirmed state only; reconcile aggregates with local pending changes instead of replacing them. Surface any divergence as a visible conflict. Advance/reset the cursor only after snapshot application and reconciliation are durably committed. Never silently overwrite local pending changes.

**Why this is safe:** Incremental pull works normally, while stale desktops rebuild explicitly instead of guessing.

**Blocks D4.1:** Yes.

**Approval authorizes:** Initial 30-day server change-window retention, safe cursor expiry, bounded resnapshot and preservation/reconciliation rules for local pending changes and unresolved conflicts.

## 9. Conflict-resolution UI and resolver authority

**Issue:** Desktop and Rails state can disagree for sensitive patients, MRNs or appointment lifecycle changes.

**Risk if no decision:** Someone could accept an unsafe merge or silently discard evidence.

**Recommended default:** Keep every unresolved conflict open and preserve its evidence across retries, cursor expiry and resnapshot. Require human review for sensitive patient, MRN and appointment lifecycle conflicts, including rejected offline appointment slots. A resolver must have synchronization conflict permission, applicable entity permission and active hospital membership.

**Why this is safe:** Resolution is explicit, authorized, atomic and audited; it cannot be a silent blanket merge.

**Blocks D4.1:** Yes.

**Approval authorizes:** Conflict resolution UI/access and server acceptance of explicit server/client/allowlisted merged resolutions.

## 10. Pull/replay contract

**Issue:** The desktop can currently upload outbox events but has no completed pull/replay contract.

**Risk if no decision:** Servers could create changes that the desktop never receives, or replay could duplicate or reorder state.

**Recommended default:** Rails publishes ordered server changes after an opaque cursor. The desktop commits a pull page locally before advancing its cursor. Pull replay is idempotent and preserves parent/child boundaries and open conflicts.

**Why this is safe:** It provides incremental server-to-desktop coordination without using timestamps or local desktop sequence numbers as server authority.

**Blocks D4.1:** Yes.

**Approval authorizes:** Incremental pull, cursor advancement, server replay ordering and bounded resnapshot.

## 11. Three-version semantics

**Issue:** Desktop `change_log.version` is only a local integer. It does not represent server state.

**Risk if no decision:** Rails could treat stale local integers as server authority or miss concurrent edits.

**Recommended default:** Keep three separate values:

- `local_version`: the desktop integer revision for one aggregate, advanced by local mutations to that aggregate. It is local concurrency metadata only and is never compared as authority against a server version.
- `base_server_version`: the opaque Rails version of that same aggregate last acknowledged/pulled and used as the basis for the local mutation. It is `null` only when the aggregate has no central record; it is not inferred from a local integer or timestamp.
- `server_version`: the opaque version assigned by Rails to that same aggregate after an accepted mutation or pull. The desktop stores and returns it as the next base; it does not create, increment, order across aggregates, or equate it with a local version.

All three values are scoped to the same aggregate identity and hospital context. Rails validates the base against its current aggregate state; mismatches require conflict handling rather than silent replacement.

**Why this is safe:** Desktop clocks and integer revisions cannot override Rails authority.

**Blocks D4.1:** Yes.

**Approval authorizes:** The aggregate-scoped three-version upload/acknowledge/pull contract and mismatch handling.

## 12. Parent/child transaction atomicity

**Issue:** Patient and appointment history or other approved child data must not be partly acknowledged.

**Risk if no decision:** A desktop could receive a parent acknowledgement even when child or history state failed to commit.

**Recommended default:** Apply each approved patient or appointment aggregate completely in one Rails transaction. No acknowledgement is emitted until the transaction commits. Retries replay the unchanged batch through idempotency receipts.

**Why this is safe:** The desktop and Rails cannot diverge through a partial aggregate commit.

**Blocks D4.1:** Yes.

**Approval authorizes:** All-or-nothing application and acknowledgement for approved patient and appointment aggregates.

## Decisions that must be approved before D4.1

All proposed details in this document require explicit owner approval before implementation, including patient fields/conflicts, appointment fields/lifecycle/history and overlap rules, MRN reassignment, device lifecycle, provider/source-user attribution, upload permission/role grants, retention and recovery, conflict UI/authority, pull/replay, aggregate-scoped three-version semantics and aggregate atomicity. Previously recorded D4.0 scope approvals remain unchanged; this amendment records no new approvals.

## Staged implementation approval gates

Each gate must be explicitly recorded by the owner in the approval register. Approval of this proposal alone does not satisfy a gate or authorize code changes.

1. **Gate 1 — Contract and authority:** approve exact projections, source-ID attribution and identity separation, offline appointment pending/acceptance behavior, transactional overlap rules, aggregate-scoped version semantics and conflict behavior. **Status: awaiting explicit owner approval.**
2. **Gate 2 — Security and schema:** approve device/facility contract, runtime permission review, whether to add `synchronization.upload`, the distinct retry semantics, entity permissions and minimum role grants. Any permission or schema migration requires its own recorded authorization. **Status: awaiting explicit owner approval.**
3. **Gate 3 — Reliability and recovery:** approve 30-day initial receipt and cursor retention, older-retry recovery, cursor expiry/resnapshot, preservation of pending changes and unresolved conflicts, and aggregate atomicity. **Status: awaiting explicit owner approval.**
4. **Gate 4 — D4.1 implementation authorization:** authorize the bounded vertical slice only after Gates 1–3 are explicitly approved and recorded. Implementation must test the approved boundaries and may not expand scope. **Status: blocked; not approved.**

## Details the engineering team can handle after approval

After owner approval, engineering may choose the normal implementation details within these agreed boundaries, including:

- Rails table and projection names.
- PostgreSQL constraints and indexes.
- API field types and response shapes.
- Receipt cleanup jobs.
- Cursor storage implementation.
- Specific retry/backoff values.
- Test fixtures and error-code names.

Engineering must not expand scope or silently change the approved safety boundaries.

## Exact next milestone

Once the owner records the required staged approvals, the next milestone is:

**D4.1 — approved contract implementation foundation**

It begins with:

1. Complete Gates 1–3 with explicit owner decisions in the register.
2. Record Gate 4 authorization before any D4.1 implementation.
3. Implement only the approved device/facility, permission, projection, conflict, receipt and cursor slices.
4. Verify contract and database behavior for atomicity, overlap, retry/recovery, resnapshot and conflicts.

This document does not itself make D4.1 approved or ready.
