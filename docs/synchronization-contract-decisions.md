# D4.0.2 Synchronization Contract Decisions

**Status:** D4.0.6 owner-approved scope and direction; unresolved implementation decisions remain PROPOSED

## Desktop assessment status

The referenced desktop `docs/synchronization-schema-assessment.md` was not accessible in the repository or session/project files. Desktop table names and field schemas are unresolved and must not be inferred.

## Decision register

| Decision | Alternatives | Recommended option | Reason | Consequence | Approval |
|---|---|---|---|---|---|
| Desktop synchronization authority | Desktop as sole authority; Rails as sole authority; acknowledged shared authority | Shared authority after server acknowledgement | Preserves offline operation without granting stale client authority | Requires server versions and conflict handling | Pending |
| Initial synchronized entities | All clinical modules; selected aggregates | Patient and appointment candidates only | Lowest unresolved clinical/financial finality risk | Consultations, pharmacy, billing and IPD remain deferred | Pending |
| Patient synchronization | Full profile; patient identifiers only | Deferred until desktop assessment | Sensitive aggregate fields and relationship structure are unknown | No patient sync implementation | Pending |
| Appointment synchronization | Raw table rows; aggregate | Aggregate with server slot transaction | Prevents duplicate slot allocation and stale edits | Affects desktop aggregate model | Pending |
| Prescription synchronization | Mutable rows; append-only | Append-only lifecycle, deferred | Dispensing and cancellation are irreversible/high-risk | No initial prescription sync | Pending |
| Laboratory synchronization | Mutable result; amendment record | Append-only amended result, deferred | Preserves original diagnostic data | No initial laboratory sync | Pending |
| Pharmacy stock | Event replay; snapshot | Transactional stock movement, deferred | Prevents negative stock or double deduction | No initial stock sync | Pending |
| Billing/payments | Editable rows; append-only commands | Append-only server posting, deferred | Financial records need immutability and audit | No initial billing sync | Pending |
| IPD/beds | Mutable bed state; allocation transaction | Server-transactional bed allocation, deferred | Prevents over-allocation | No initial IPD sync | Pending |
| Identifier mapping | Client integer IDs; client UUID; server UUID | Stable UUID plus mapping from desktop IDs | UUID is supported by Rails and reduces collision risk | Desktop schema migration may be required | Pending |
| Version detection | Updated timestamp; integer revision; opaque server version | Opaque server version plus base check | Avoids clock and concurrent edit ambiguity | Desktop stores opaque token | Pending |
| Cursor | Timestamp; sequence number; opaque token | Opaque monotonic server transaction cursor | Avoids missing and duplicated pages | Desktop treats cursor as opaque | Pending |
| Upload atomicity | All batch or one row | Explicit aggregate/all-or-nothing where documented | Prevents partial parent-child invalid state | Contract needs aggregate-specific atomicity | Pending |
| Idempotency scope | Global key; user/device/hospital | User + device + hospital + canonical batch hash | Prevents key reuse across tenants/devices | Server stores receipts | Pending |
| Conflict resolution | Last-write-wins; merge; human review | No silent overwrite; explicit resolution | Clinical and financial safety | Human review for sensitive fields | Pending |
| Upload permission | Reuse synchronization.retry; reuse entity permissions; new permission | Add `synchronization.upload` plus entity-specific permission | Least privilege and clear audit semantics | Permission catalog and role grants require migration/approval | Pending |
| Pull permission | Entity permissions; synchronization.read | `synchronization.read` | Existing permission already defined | Payload must still authorize each entity | Pending |
| Conflict permission | Entity update permissions; synchronization conflict permission | `synchronization.conflict_resolution` | Existing permission already defined | Clinical entity permissions may also be required | Pending |
| Cursor expiry | No expiry; fixed period; snapshot | No fixed production period; use owner-approved resnapshot | Long offline periods require reconciliation rather than silent expiry | Resnapshot policy is required | PROPOSED |
| Initial web synchronization | Web joins server change log; web excluded | Server-originated web changes in change log | Avoids desktop stale pulls | Web mutation implementation remains future | Pending |
| Desktop assessment availability | Hidden/inaccessible; accessible | Desktop assessment is incorporated | The assessment exists in this repository and contains 44 application tables | Desktop-specific reconciliation is now evidence-based | Accepted |
| Initial synchronized scope | All desktop clinical modules; one aggregate; selected candidates | Facility/provider/patient/appointment/history only | Audit metadata is deliberately deferred | Deferred clinical and audit domains remain excluded | APPROVED |
| Patient aggregate | Independent table child operations; aggregate | Aggregate payload with complete parent/child snapshot | Patient has profile, consent and clinical relationships | Exact child field schema remains unresolved until payload review | Pending approval |
| Appointment aggregate | Separate row and history events; aggregate | Aggregate plus append-only history event | Desktop status/cancellation and slot uniqueness require server serialization | Cross-device slot conflict policy is required | Pending approval |
| Local human-facing counters | Synchronize counters; map server IDs; keep local-only | Keep counters local-only | Counter tables are local allocation state | Server uniqueness/counter policy remains unresolved | Pending approval |
| Base version | Desktop timestamp; desktop integer version; opaque server version | Desktop integer version is the initial `base_version`; server returns opaque `server_version` | The assessment confirms integer `version` on major desktop aggregates | Provisional until field-level Rails projection exists | Pending approval |
| Soft deletion | Hard delete; tombstone; lifecycle-only | Preserve `deleted=1` as a tombstone; retain void/status rows | Desktop uses soft-delete and status/void lifecycle | Tombstone retention policy required | Pending approval |
| Audit/log replication | Exclude all audit; full clinical payload; metadata-only | Local-only and deferred | Desktop audit/access/history tables are append-only | No D4.1 audit implementation | DEFERRED |
| Local auth/RBAC | Synchronize accounts/sessions; local snapshot; local-only | Keep local users, sessions, recovery codes and role mappings local-only | Desktop offline auth and keyring are separate from central identity | Central identity mapping to local actor remains unresolved | Approved for local-only |

## D4.0.4 final approval register

| Decision | Proposed decision | Reason | Risk | Approval status | Implementation dependency |
|---|---|---|---|---|---|
| Version separation | `local_version`, `base_server_version`, and `server_version` remain separate | Desktop integer versions prove nothing about Rails projection revisions | Mapping versions incorrectly can cause stale writes or false conflicts | APPROVED | D4.3 server projection and D4.4 pull cursor |
| Initial scope | Facility/device mapping, provider, patient, appointment/history | These are the owner-approved initial vertical slices | Audit metadata is deferred; exact patient/appointment projections remain blocked | APPROVED | D4.1 entity projection review |
| Facility mapping | Server-owned device/facility/hospital mapping | Desktop singleton is local context, not tenant authority | Misassociation could disclose or mutate another hospital | APPROVED | Device registration/mapping contract |
| Provider mapping | Stable desktop UUID; optional central user mapping | Provider identity differs from login identity | Incorrect identity joins could grant or attribute authority | APPROVED | Rails provider projection |
| Audit replication | Deferred; no D4.1 audit synchronization | PHI and secrets must not enter general audit payloads | Audit retention/redaction remains separately unresolved | DEFERRED | Future audit vertical slice |
| Patient concurrency | Base-server-version plus field/conflict checks | Allergies, consent and identity cannot be silently merged | Clinical data loss if server merge is too broad | APPROVED | Patient projection and conflict schema |
| Appointment concurrency | Transactional slot allocation plus append-only history | Prevents duplicate/rescheduled slot ownership | Hardest initial concurrency case | APPROVED | Appointment projection and database constraints |
| Batch policy | Desktop 100-event/512 KB limits; server transaction per approved aggregate | Existing desktop limits are verified | Large aggregate and partial-batch semantics need load tests | APPROVED | D4.3/D4.4 implementation |
| Idempotency | User/device/hospital plus canonical request hash | Prevents cross-device and cross-hospital key reuse | Misuse can replay a wrong or stale result | PROPOSED | Idempotency receipt table |
| Upload permission | Introduce `synchronization.upload` plus entity permissions | Existing `synchronization.retry` is not an upload grant | Role migrations and role-grant decisions | PROPOSED | Migration and role/permission approval |
| Pull/status permission | Require `synchronization.read` | Existing permission is already defined | Payload may also need entity-specific read permission | Proposed | Entity read policy |
| Conflict permission | Require `synchronization.conflict_resolution` plus entity permission where applicable | Existing permission is already defined | Clinical conflict resolution may require human review | Proposed | Conflict workflow approval |
| Cursor expiry | No fixed 24-hour production policy | Long offline periods require reconciliation/resnapshot | Retention and resnapshot implementation remain unresolved | PROPOSED | Server cursor retention implementation |
| Deferred domains | Consultations, prescriptions, laboratory, pharmacy, billing, IPD/bed remain deferred | Avoid irreversible clinical/financial and stock conflicts | Functional scope remains limited in D4.1 | DEFERRED | Future vertical slices |

## D4.0.10 reconciliation

The actual D4.0.9 desktop cross-check report was unavailable on this computer. The reconciliation in [D4.0.10 Reconciliation](synchronization-d4.0.10-reconciliation.md) uses the task-supplied findings and existing desktop assessment. Desktop evidence is 44 application tables, UUIDv7 text IDs, local integer versions, singleton facility/device state, local counters, exact appointment slots and append-only appointment history.

The central contract remains multi-desktop and multi-installation per hospital. Facility/device singleton state maps to server identity but never becomes authority itself.

The following remain owner approval gates, not approved implementation:

- Exact Rails patient and appointment schemas.
- Appointment slot/lifecycle and conflict mapping.
- Central MRN reassignment.
- Device registration/reactivation/reassignment.
- `synchronization.upload` and role grants.
- Receipt/cursor retention and resnapshot.
- Conflict resolver authority/UI.

## D4.0.11 verified desktop correction

The transferred D4.0.9 report confirms that desktop `change_log.version` is only an integer event/domain version. It does not implement `local_version`, `base_server_version` and `server_version` separately.

Other verified gaps include missing central facility/device mapping, local-only MRN and appointment counters, no central slot reservation, no pull replay and no server acknowledgement version.

The final reconciled contract is [D4.0.11 Final Reconciliation](synchronization-d4.0.11-final-reconciliation.md). Pending decisions remain pending; D4.1 is not ready.
