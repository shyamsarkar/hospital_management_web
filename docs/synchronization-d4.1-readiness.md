# D4.1 Synchronization Implementation Readiness

**Status:** Owner-approved on 2026-12-25. The bounded D4.1 vertical slice is authorized subject to mandatory staged engineering reviews. Production deployment is not authorized.

## Ready technical decisions

1. Initial scope: facility/device mapping, providers, patients, appointments and appointment history.
2. Audit/access synchronization is deferred.
3. Three version values remain distinct.
4. Parent/child D4.1 aggregates must be atomic.
5. Appointment slot allocation is server-controlled.
6. Patient sensitive fields require explicit conflict handling.
7. MRN uniqueness is server/reconciliation authority.
8. Providers do not imply Rails login users.
9. Local users, sessions, recovery codes and local RBAC remain local-only.
10. Desktop outbox is 100 events/512 KB; server limits remain implementation-dependent.

## Remaining implementation blockers

### Device registration and facility mapping

D4.1.1 is implemented and locally verified. It provides server-provisioned facilities, server-controlled device registration, activation/revocation, epoch validation, forced RLS, and audited lifecycle transitions. See [D4.1.1 device registration](synchronization-device-registration.md).

Remaining outside D4.1.1:

- No client facility-provisioning or device-reassignment endpoint exists.
- No synchronization upload or pull endpoint calls the device access guard yet.
- Do not begin synchronization data processing until the approved contract, permission, and recovery reviews for that stage are complete.

### Provider projection

- Final Rails projection schema
- Optional provider-to-user foreign key
- Preserve desktop user IDs as source identifiers with source context; never assume they equal Rails user IDs
- Keep provider identity separate from login identity
- Pull ordering and provider deactivation behavior

### Patient projection

- Exact field projection
- Central MRN allocation/reconciliation workflow
- Sensitive conflict UI
- Tombstone/restore policy
- Aggregate child relationships

### Appointment projection

- Exact field projection
- Offline-created appointments remain pending until Rails confirms the slot
- Rejected slots create visible conflicts and preserve the local appointment/pending change
- Rails transactionally rejects overlapping appointments for a provider; exact start-time uniqueness alone is insufficient
- Append-only history replay
- Cancel/reschedule lifecycle mapping

### Authorization

Technical recommended permission mapping:

| Operation | Synchronization permission | Entity permission |
|---|---|---|
| Provider upload | `synchronization.upload` owner-approved; implementation pending | `users.update` or a future provider-specific permission |
| Patient upload | `synchronization.upload` owner-approved; implementation pending | `patients.create` or `patients.update` |
| Patient delete/tombstone | `synchronization.upload` owner-approved; implementation pending | `patients.archive` |
| Appointment upload/history | `synchronization.upload` owner-approved; implementation pending | `appointments.create`, `appointments.update`, or `appointments.cancel` |
| Pull/status | `synchronization.read` | Entity-specific read permissions may also apply |
| Conflict resolution | `synchronization.conflict_resolution` | Entity update/archive/cancel permission |

The owner approved this mapping on 2026-12-25. Reinspection of the actual [runtime permission catalog](../backend/app/services/authorization/permissions.rb) confirms `synchronization.read`, `synchronization.retry`, and `synchronization.conflict_resolution`; `synchronization.upload` is absent. Never treat retry permission as upload permission. The dedicated upload permission and minimum role grants are approved for implementation; exact grants, migration design and security tests remain mandatory engineering reviews.

## Reliability design

### Idempotency receipt

Recommended server fields:

- Receipt UUID
- Canonical Idempotency-Key
- Hospital ID
- Device ID
- Authenticated user ID
- Canonical request SHA-256
- Per-change result snapshot
- Processing state
- Received and completed timestamps
- Expiry timestamp

The owner-approved initial receipt retention is 30 days. For a retry after receipt expiry, pause the batch and reconcile stable event/aggregate identifiers and versions against central state. If prior acceptance is verifiable, return its verified outcome; if unaccepted, resubmit only the unchanged operation through normal authentication, authorization, idempotency and version checks. Preserve an ambiguous outcome as a visible conflict rather than blindly replaying it.

### Cursor

Cursor values must be opaque and ordered by a server durable transaction boundary.

The owner-approved initial server change-window retention is 30 days.

Recommended behavior:

- If a cursor is expired or unknown, return `410 cursor_expired`.
- If a cursor expires, preserve local state.
- Rebuild through an explicit bounded resnapshot and reconcile it with local pending changes.
- Preserve every unresolved conflict and its evidence through expiry, resnapshot and retry.
- Apply server data without replacing pending local changes; surface divergence as visible conflicts.
- Advance the local cursor only after a page is committed locally.

### Aggregate-scoped versions

The three values remain distinct and are scoped to one aggregate identity and hospital context:

- `local_version` is the desktop integer revision for that aggregate, advanced by local mutations. It is local concurrency metadata, not server authority.
- `base_server_version` is the opaque Rails version last acknowledged/pulled for that same aggregate and used as the basis for the local mutation. It is `null` only if no central aggregate exists, never because a local integer or timestamp is unavailable.
- `server_version` is the opaque version Rails assigns to that aggregate after acceptance or pull. The desktop stores it as the next base and never creates, increments, compares across aggregates or equates it with a local version.

Rails checks the base against its current aggregate state. A mismatch requires conflict handling, not silent replacement. This aggregate-scoped detail was approved on 2026-12-25. Concrete contract implementation remains subject to engineering review.

### User attribution

The owner-approved decision preserves desktop actor IDs as source identifiers, with enough source context to avoid assuming a shared identity namespace. Never assume a desktop user ID equals a Rails user ID. Any mapping must be explicit and separately reviewed. Provider identity remains distinct from provider-to-login mapping, membership and permission.

### Aggregate atomicity

Patient and appointment aggregates must be all-or-nothing for the approved server projection.

No server acknowledgement may be emitted for an aggregate before:

- Parent exists
- Child relationships are valid
- MRN/slot uniqueness passes
- Permissions pass
- PostgreSQL transaction commits

## Exact next implementation sequence

D4.1 owner gates were approved on 2026-12-25 as recorded in the [approval register](synchronization-approval-register.md). The bounded implementation is authorized subject to the mandatory engineering reviews below.

| Gate | Required owner decision | Status |
|---|---|---|
| Gate 1 — Contract and authority | Exact projections; actor source identifiers; appointment pending/acceptance and overlap rules; aggregate-scoped versions; conflict behavior | APPROVED (D4.0.14) |
| Gate 2 — Security and schema | Device/facility contract; rechecked runtime permission catalog; distinct retry semantics; dedicated upload permission; entity permissions and minimum grants | APPROVED (D4.0.14); exact migration/grant review required |
| Gate 3 — Reliability and recovery | Initial 30-day receipt/cursor retention; older-retry reconciliation; expiry/resnapshot; preserve pending changes and unresolved conflicts; aggregate atomicity | APPROVED (D4.0.14) |
| Gate 4 — Implementation authorization | Bounded D4.1 vertical slice within the approved scope | AUTHORIZED WITH ENGINEERING CONDITIONS (D4.0.14) |

### Mandatory engineering reviews before implementation advances

- Review concrete projections, API shapes, source identity mapping, appointment lifecycle/interval semantics and aggregate-scoped version handling against the approved contract.
- Review the actual permission catalog, exact minimum role grants, migration design and authorization tests. `synchronization.retry` must never grant upload.
- Review and test transactional provider-overlap prevention, aggregate atomicity, older-retry reconciliation, cursor expiry/resnapshot, and preservation of pending local changes and unresolved conflicts.
- Verify offline appointment pending status, visible rejected-slot conflicts and permission enforcement with focused tests; resolve findings before advancing the affected implementation stage.
- Production deployment requires separate owner authorization and is not included in D4.0.14.

## D4.0.10 reconciliation status

The D4.0.9 desktop report was unavailable, so this file is reconciled with the supplied D4.0.9 findings and [desktop schema assessment](synchronization-schema-assessment.md). The reconciliation report is [D4.0.10 Reconciliation](synchronization-d4.0.10-reconciliation.md).

The verified desktop evidence supports:

- UUIDv7 text identifiers and local integer versions.
- Local outbox/event/batch fields.
- Singleton local facility/device state.
- Local MRN and appointment counters.
- Exact-slot appointment indexes.
- Append-only appointment history.
- The absence of central base/server-version fields and completed pull/replay.

This was the readiness status at D4.0.10. The D4.0.14 owner decision later authorized bounded implementation subject to engineering review.

## D4.0.11 final evidence status

The transferred D4.0.9 report was hash- and size-verified. It establishes:

- `change_log.version` is not the full three-version contract.
- Local MRN and appointment counters do not provide central authority.
- Exact appointment slot and appointment-history evidence exists, but Rails projection/lifecycle authority does not.
- Device/facility singletons lack central identity mapping.
- Pull replay and server acknowledgement versions are missing.

See [D4.0.11 Final Reconciliation](synchronization-d4.0.11-final-reconciliation.md).

At D4.0.11, the report was evidence for contract correction, not owner approval or implementation readiness. D4.0.14 later recorded owner approval and bounded implementation authorization subject to engineering reviews.

## D4.1 final owner approval proposal

The owner-facing safe-default proposal is [D4.1 Final Owner Approval Proposal](synchronization-d4.1-final-owner-approval.md).

At the time of this proposal reference, the owner decision had not yet been recorded. That status was superseded by D4.0.14 below.

## D4.0.13 proposal amendment

The amended proposal adds receipt/cursor recovery, appointment, attribution, permission-catalog and version clarifications and staged approval gates. At the time of D4.0.13, no new approval had been recorded. The D4.0.14 owner decision below supersedes that status.

## D4.0.14 owner approval and implementation readiness

- **Approval date:** 2026-12-25.
- **Approved proposal revision:** SHA-256 `4e2840a6cc703e8168ef79f146bbf7866836cc28f7eb0ba8ab18d649065e2b12` (the exact proposal content submitted for approval before its approval record was appended).
- **Owner gates:** Gates 1–3 approved; Gate 4 bounded implementation authorization granted with engineering conditions.
- **Next:** Engineering may begin the approved D4.1 vertical slice, but each affected stage must complete the reviews and focused verification above before implementation advances.
- **Limits:** No deferred domains, audit/access synchronization or production deployment are authorized. This approval-recording task made no runtime, migration or permission changes.

## D4.1.1 facility and device registration foundation

**Status:** Implemented and locally verified. This is limited to the Rails facility/device registration foundation; it does not implement patient/provider/appointment projections or synchronization transport.

- Database migration `20261225004000` is applied to development and test databases using the separate migration role.
- Facilities are server-provisioned. Device registration requires a validated hospital context, active membership, and `devices.register`; clients cannot supply hospital authority or server epoch.
- Activation and revocation require their separate existing permissions and record audit events transactionally. Revocation is terminal in this milestone.
- Tenant-scoped RLS, hospital/facility integrity constraints, globally unique desktop source IDs, lifecycle checks, and runtime least privilege are implemented.
- `Devices::AccessGuard` fails closed for pending/revoked devices, inactive facilities, and stale epochs. No synchronization route uses it yet.
- The [device registration contract](synchronization-device-registration.md) and main [OpenAPI document](../backend/docs/openapi.yaml) describe the implemented endpoints and errors.

### D4.1.1 engineering review gates

| Review | Result |
|---|---|
| A. Contract correctness | Passed in D4.1.1-R3: registration attributes are read only from an `application/json` request body; query registration keys and unknown body keys are rejected; malformed JSON returns a 400 error envelope. |
| B. Authentication and authorization | Passed: focused tests cover membership, per-operation permission, context hints, cross-hospital isolation, revoked devices and stale epochs. Forced RLS contexts run uncached; a focused query-cache regression spec now verifies isolation across hospital contexts. |
| C. Migration and database integrity | Passed: migration applied on development/test; forced RLS, check constraints, foreign keys, indexes and absence of runtime DELETE grants verified. Refused and successful rollback/re-migration were verified in an isolated disposable PostgreSQL 16.11 database. |
| D. Concurrency and reliability | Passed for reviewed behavior: concurrent duplicate-registration and activation specs pass; a disposable concurrent activation/revocation probe ended revoked with consistent audit records. State changes and audit writes are atomic. |
| E. Regression tests | Passed: full RSpec 58 examples/0 failures (two deprecation warnings from existing `:unprocessable_entity` matchers in `auth_spec.rb`), full RuboCop 62 files/no offenses, including registration, tenant/query-cache isolation, lifecycle, audit and database constraints. |
| F. OpenAPI validation | Passed: both OpenAPI 3.1 documents parse, local references resolve, and Redocly lint reports no unignored findings. A single no-input CSRF-bootstrap 4xx heuristic is narrowly waived in the lint-ignore file. |
| G. GitHub Actions CI | Outstanding: setup configuration is corrected, but no successful run exists for these uncommitted changes. The workflow triggers only on push/pull request; no push was made. |

### Remaining risks and D4.1.2 gate

- Facility creation/status administration remains a server-side provisioning responsibility; no portal facility-management workflow was added.
- The access guard is not yet attached to synchronization endpoints. It must be enforced before any upload, pull, or other device-scoped synchronization processing exists.
- The exact historical proposal blob `204602037acb82bec3e8f47bc740639a9077c725` hashes to `4e2840a6cc703e8168ef79f146bbf7866836cc28f7eb0ba8ab18d649065e2b12`. The owner accepted the amended governing revision with SHA-256 `d96f2271c079eca43962188a00479a7b7dec19f500f46fa345969561e46d2713`, preserved as blob `9eb10fe1fa884221c45a49a299710e851923883d`. This approval is separate and does not replace the historical fingerprint.
- The owner explicitly approved Decisions A–D on 2026-12-25; verbatim decision wording is in the [approval register](synchronization-approval-register.md) and the [governing proposal](synchronization-d4.1-final-owner-approval.md). Facilities are centrally provisioned; facility assignment is optional and hospital-bound. Revocation remains terminal in D4.1.1; future reactivation requires separate owner approval, a new security epoch and audit evidence. Decision D makes all remaining reviews prerequisites for D4.1.2.
- Local development/test migration statuses show all migrations up. D4.1.1-R3 full RSpec is 58 examples/0 failures; RuboCop is 62 files/no offenses. Focused RLS/query-cache and lifecycle/concurrency probes passed.
- Runtime inspection confirms non-superuser `hms_migrator`/`hms_api` roles, forced RLS on facilities/devices, expected RLS policies and runtime grants limited to SELECT/INSERT/UPDATE for these tables.
- The actual GitHub Actions run [51726559981](https://github.com/shyamsarkar/hospital_management_web/actions/runs/51726559981) failed in Ruby setup before tests because `ruby-version` interpreted the file path as an engine. The workflow now lets `ruby/setup-ruby` discover `.ruby-version` from its configured `working-directory: backend`; CI remains outstanding until a successful workflow run verifies this change.
- Migration rollback and re-migration passed in a fresh disposable PostgreSQL 16.11 container. Refused rollback left both tables and seeded rows intact; empty rollback succeeded and the migration reapplied.
- OpenAPI YAML parses and local references resolve. Both documents pass Redocly lint with no unignored findings. A single documented, operation-specific waiver covers the `operation-4xx-response` heuristic for the no-input CSRF bootstrap; no unsupported response was invented.
- API contract and OpenAPI review passed in D4.1.1-R3. D4.1.2 has not started and remains blocked until the actual GitHub Actions workflow succeeds and all Decision D engineering gates pass; the four owner decisions are not implementation authorization for D4.1.2.

**Milestone disposition:** The API and OpenAPI blockers are resolved. D4.1.1 is not yet accepted as a completed engineering/review milestone because CI has no successful run for the corrected workflow.

## D4.1.1-R3 API/OpenAPI/CI reconciliation — 2026-12-25

- Registration now reads allowlisted fields exclusively from the JSON request body, rejects registration keys in the query string and unexpected body fields, and requires `application/json`. Malformed JSON receives a controlled 400 error envelope. Authentication, active membership, permission, hospital-context derivation, RLS, ownership and lifecycle behavior are unchanged.
- Added request coverage for query-only attributes, query attributes alongside a valid JSON body, malformed JSON, non-JSON bodies and invalid field types. Existing unknown-body-field, cross-hospital, cache-isolation, duplicate, lifecycle and audit coverage remains.
- Both OpenAPI documents now use OpenAPI 3.1 nullable unions, include relative server metadata and an explicit `NOASSERTION` license identifier. The implemented API documents body-only registration and the malformed-body response. The synchronization document remains explicitly a draft with no implemented synchronization routes.
- Redocly lint passed for both documents with no unignored errors or warnings. The only ignore is the 4xx heuristic at `/api/v1/auth/csrf`; this no-input token-bootstrap operation has no client 4xx path, so no fictitious response was added.
- `.github/workflows/backend-ci.yml` now relies on `ruby/setup-ruby`'s documented version-file discovery with `working-directory: backend`, so it reads the repository's `backend/.ruby-version` (`ruby-4.0.1`). The prior actual run [51726559981](https://github.com/shyamsarkar/hospital_management_web/actions/runs/51726559981) failed at Ruby setup. No run of the corrected workflow is available: the workflow only triggers on push/pull request, and this task made no push. CI therefore remains outstanding.
- Regression results: focused device request specs **17 examples, 0 failures**; full RSpec **58 examples, 0 failures** (two deprecation warnings from existing `:unprocessable_entity` matchers in `auth_spec.rb`); RuboCop **62 files, no offenses**; OpenAPI YAML parsing/reference resolution and Redocly lint passed; workflow YAML parsed; `git diff --check` passed.
- Files changed for R3: `backend/app/controllers/api/v1/devices_controller.rb`, `backend/app/controllers/concerns/api/error_handling.rb`, `backend/spec/requests/api/v1/devices_spec.rb`, `backend/docs/openapi.yaml`, `backend/docs/openapi-sync-v1.yaml`, `backend/.redocly.lint-ignore.yaml`, `.github/workflows/backend-ci.yml`, this readiness record, the approval register, `problem.md`, `progress.md`, and `backend/progress.md`.
- **Disposition:** API/OpenAPI review passed; CI remains outstanding, so D4.1.1 is not yet accepted as a completed engineering/review milestone. D4.1.2 remains blocked and was not started.
