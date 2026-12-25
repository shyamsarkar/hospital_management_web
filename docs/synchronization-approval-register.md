# D4.0 Owner Approval Register

**Status:** Initial D4.1 scope and the bounded D4.1 vertical-slice proposal are owner-approved. Implementation is authorized subject to the mandatory engineering reviews recorded below; production deployment is not authorized.

Owner approval was recorded for D4.0.6 and D4.0.14. Approval statuses below identify the applicable owner decision.

No proposed row is approved without an explicit owner decision recorded here.

## A. Initial synchronization scope

| Decision | Proposed decision | Reason | Consequence | Approval status | Blocks D4.1 |
|---|---|---|---|---|---|
| Facility/device mapping | Include as a prerequisite vertical slice | The desktop facility is a singleton and Rails is the hospital authority | A server-owned mapping is required before clinical sync | APPROVED | Yes |
| Providers | Include provider master synchronization | Providers are required by appointments and other clinical aggregates | Provider UUID and display fields need projection approval | APPROVED | Yes |
| Patients | Include as the first clinical aggregate candidate | Patients are the central desktop relationship anchor | Exact fields, child relationships and patient conflicts require approval | APPROVED | Yes |
| Appointments | Include with `appointment_history` | Appointments use server-sensitive slot allocation | Slot uniqueness and lifecycle conflict rules are required | APPROVED | Yes |
| Appointment history | Include as append-only event data | The desktop already treats history as append-only | No update/delete behavior is allowed | APPROVED | Yes |
| Audit/access metadata | Deferred from synchronization in D4.1 | Audit synchronization has additional retention/redaction requirements | Audit and access tables remain local-only in D4.1 | DEFERRED | No, deferred by design |
| Deferred clinical domains | Defer consultations, prescriptions, laboratory, pharmacy, billing, IPD/beds/transfers and report data | Their lifecycle and financial/stock constraints are unresolved | D4.1 has a narrower initial scope | DEFERRED | No, deferred by design |
| Local authentication/RBAC | Keep local users, sessions, recovery codes and role mappings local-only | Central identity and local offline authorization have separate lifecycles | No password, token, recovery or local-RBAC replication | APPROVED | No |

## B. Versioning

| Decision | Proposed decision | Reason | Consequence | Approval status | Blocks D4.1 |
|---|---|---|---|---|---|
| `local_version` | Map desktop `change_log.version` and desktop aggregate `version INTEGER` to `local_version` | It is the desktop row's optimistic-concurrency value | It has no authority over Rails projection versions | APPROVED | Yes |
| `base_server_version` | Require the last acknowledged opaque Rails projection version; `null` for a new server record | It identifies the server state on which the desktop change was based | It must not be inferred from timestamps or local integers | APPROVED | Yes |
| `server_version` | Rails returns an opaque server projection version after acknowledgement/pull | It defines the server-confirmed state independent of local clocks | The desktop stores it but never interprets or increments it | APPROVED | Yes |

The prior approval establishes that these are three distinct concepts. The aggregate-scoped contract detail below was explicitly approved with the D4.1 final owner proposal on 2026-12-25:

- Each `local_version` is the desktop integer revision for one aggregate, advanced by local mutations to that aggregate. It is local concurrency metadata, not authority over a Rails version.
- `base_server_version` is the opaque Rails version last acknowledged/pulled for that same aggregate and used as the basis for the local mutation. It is `null` only if that aggregate has no central record; it is not inferred from timestamps or local integers.
- `server_version` is the opaque version assigned by Rails to that same aggregate after an accepted mutation or pull. The desktop stores it as the next base and does not create, increment, order across aggregates, or equate it with a local version.
- Versions are scoped to one aggregate identity and hospital context. Rails checks the base against its current aggregate state; a mismatch requires conflict handling.

## C. Authorization

| Decision | Proposed decision | Reason | Consequence | Approval status | Blocks D4.1 |
|---|---|---|---|---|---|
| `synchronization.upload` | Add a dedicated upload permission through a reviewed migration, with minimum role grants | Reinspection of the actual [runtime permission catalog](../backend/app/services/authorization/permissions.rb) confirms upload is absent | Exact grant list, migration review and authorization tests remain mandatory engineering gates | APPROVED (D4.0.14) | Yes |
| Existing synchronization permissions | Keep `synchronization.read`, `synchronization.retry`, and `synchronization.conflict_resolution` distinct | These are the current catalog entries; `synchronization.upload` is absent | `synchronization.retry` must never be treated as upload permission; retry's intended operation must be separately defined | APPROVED (D4.0.14) | Yes |
| Entity-specific authorization | Require entity operation permission plus synchronization permission | Hospital-membership permission must cover each clinical operation | Exact patient/appointment mapping must pass engineering review and tests | APPROVED (D4.0.14) | Yes |

The current catalog has no `synchronization.upload`. Do not infer upload authority from `synchronization.retry` or entity permissions. The catalog was re-read for this amendment; runtime behavior is not changed by this finding.

## D. Facility/device registration

| Decision | Proposed decision | Reason | Consequence | Approval status | Blocks D4.1 |
|---|---|---|---|---|---|
| Device identity | Use a stable server-registered device UUID and desktop device epoch | The desktop already has `device_state.device_id` and `device_epoch` | Device registration activation/revocation contract is required | APPROVED (D4.0.14) | Yes |
| Hospital assignment | Server creates an explicit device/facility/hospital mapping | Desktop facility profile is a local singleton, not authority | `X-Tenant-Id` and body hospital ID remain hints | APPROVED (D4.0.14) | Yes |
| Device revocation | Server revocation halts upload/pull | Existing desktop state contains revoked-halt fields | Revoked sessions/devices fail closed | APPROVED (D4.0.14) | Yes |
| Hospital reassignment | Require a separate authorized audited process | Prevents normal sync changes from changing tenant authority | The outbox must not mutate hospital association | APPROVED (D4.0.14) | Yes |

## E. Patient projection

| Decision | Proposed decision | Reason | Consequence | Approval status | Blocks D4.1 |
|---|---|---|---|---|---|
| Exact patient fields | Synchronize only the verified desktop patient fields in the proposal | The assessment confirms identity/profile/consent/allergy fields | Engineering contract review must preserve the approved projection boundary | APPROVED (D4.0.14) | Yes |
| Exact appointment fields | Synchronize the verified appointment and append-only history projection in the proposal | The assessment confirms date/time/slot/status/history fields | Engineering contract review must preserve lifecycle and history behavior | APPROVED (D4.0.14) | Yes |
| Offline-created appointments | Keep an offline-created appointment pending central confirmation; Rails alone accepts or rejects its slot | Local creation cannot reserve a shared slot | A rejected slot remains a visible conflict; preserve the local appointment and pending change | APPROVED (D4.0.14) | Yes |
| Provider appointment overlap | Transactionally reject overlapping appointments for a provider; exact start-time uniqueness alone is insufficient | Distinct start times can still overlap when durations differ | Rails must serialize/check the provider's occupied interval as part of the booking transaction | APPROVED (D4.0.14) | Yes |
| Patient-child relationships | Preserve stable patient identity and approved aggregate boundaries | Patient is the central desktop clinical anchor | Parent/child partial upload is prohibited | APPROVED (D4.0.14) | Yes |
| Sensitive field conflicts | Never silently merge allergies, consent, identity or demographic conflicts | These fields can cause clinical harm or privacy disclosure | Human or field-specific resolution may be required | APPROVED | Yes |
| Patient tombstone | Preserve `deleted=1` as a server tombstone | Desktop soft-delete is lifecycle evidence, not hard deletion | Restore semantics remain an explicit future decision | APPROVED | Yes |

## F. Provider identity

| Decision | Proposed decision | Reason | Consequence | Approval status | Blocks D4.1 |
|---|---|---|---|---|---|
| Provider ID | Reuse desktop UUIDv7 `providers.id` as stable provider ID | The desktop already uses stable text UUIDs | An immutable mapping or Rails projection is required | APPROVED (D4.0.14) | Yes |
| Provider/central-user relation | Optional mapping; provider does not imply a Rails login user | Providers may exist without accounts | Central membership/permission checks remain independent | APPROVED (D4.0.14) | Yes |
| Desktop user attribution | Preserve desktop user IDs as source identifiers with source context; never assume they equal Rails user IDs | Desktop users and Rails login identities have separate identity domains | Any mapping is explicit; provider and login identities remain separate and mapping grants no membership or permission | APPROVED (D4.0.14) | Yes |
| Provider deactivation | Synchronize `active=0` as deactivation | The desktop has no hard-delete provider lifecycle | Historical references remain stable | APPROVED (D4.0.14) | Yes |

## G. Audit data

| Decision | Proposed decision | Reason | Consequence | Approval status | Blocks D4.1 |
|---|---|---|---|---|---|
| Allowed metadata | Event ID, hospital ID, device ID, redacted actor mapping, role, resource type/ID, operation ID, action, UTC timestamp and redacted result/error | Minimum append-only synchronization evidence | Clinical narratives and patient attributes are excluded | PROPOSED | Yes |
| Redaction | Redact patient names/MRN, diagnosis, clinical text, financial values, secrets and raw payload JSON | The audit tables must not become a sensitive clinical payload channel | The exact allowlist and hash/pseudonym policy require approval | PROPOSED | Yes |
| Retention | No retention period is approved; follow a server-owned retention policy | Clinical and access evidence has legal/operational implications | D4.1 cannot define retention until an owner rule exists | PROPOSED | Yes |
| Access permission | Require synchronization and audit permissions; portal visibility remains separately authorized | Central audit visibility is not synonymous with synchronization authority | Entity-level sensitive audit details remain restricted | PROPOSED | Yes |

## H. Human-facing identifiers

| Decision | Proposed decision | Reason | Consequence | Approval status | Blocks D4.1 |
|---|---|---|---|---|---|
| MRN uniqueness | Server allocates or reconciles MRNs; local counter values are not authoritative | Independent desktop counters can collide | Safe central reconciliation and collision workflow remain required | APPROVED | Yes |
| Offline-generated codes | Preserve desktop UUID and code on upload; server validates uniqueness | Human-facing codes must remain stable | Server collision handling cannot silently overwrite a record | PROPOSED | Yes |
| Collision handling | Reconciliation must preserve original patient identity and handle reassignment through an audited human decision | Silent reassignment is unsafe | Record old/new MRN, patient and reviewer; never silently overwrite | APPROVED (D4.0.14) | Yes |

## I. Reliability

| Decision | Proposed decision | Reason | Consequence | Approval status | Blocks D4.1 |
|---|---|---|---|---|---|
| Batch atomicity | Apply approved parent/child aggregate atomically; no partial parent/child state | The desktop payload may contain aggregate dependencies | Independent per-change partial results require explicit D4.1 schema approval | APPROVED | Yes |
| Idempotency retention | Keep receipts for an initial 30 days, scoped by user/device/hospital and canonical request hash; reconcile older retries without blind replay | Prevents cross-device and cross-hospital key reuse while retaining recovery after receipt expiry | After expiry, pause and reconcile stable IDs/versions; verify prior acceptance, resubmit only unchanged unaccepted work through normal checks, or preserve ambiguity as a visible conflict | APPROVED (D4.0.14) | Yes |
| Cursor retention | Retain the server change window for an initial 30 days | Long offline periods must remain recoverable without relying on an unbounded history | An expired/unknown cursor returns `410 cursor_expired` and requires explicit bounded resnapshot | APPROVED (D4.0.14) | Yes |
| Resnapshot and local state | Apply a bounded snapshot only after reconciliation with local pending changes; preserve the outbox and every unresolved conflict | Prevents silent loss or divergent replay | Never replace pending local state; surface divergence as a visible conflict and advance/reset the cursor only after durable application/reconciliation | APPROVED (D4.0.14) | Yes |
| Conflict preservation | Keep unresolved conflicts and their evidence open across retries, cursor expiry and resnapshot | Recovery must not erase unresolved decisions or evidence | Resolution remains explicit and authorized | APPROVED (D4.0.14) | Yes |
| Partial failure | Server returns per-change status only for independently addressable operations | A single batch may contain mixed results | Desktop must durably mark each result separately | PROPOSED | Yes |

## Consistency requirements

- `local_version`, `base_server_version`, and `server_version` remain distinct.
- The aggregate-scoped interpretation above was approved on 2026-12-25 (D4.0.14).
- Client hospital IDs and tenant headers establish no tenant authority.
- Sensitive clinical data is never silently overwritten.
- Offline appointment creation is pending until Rails confirms the slot; rejected slots remain visible conflicts, and Rails enforces provider interval overlap transactionally.
- Desktop actor IDs remain source identifiers; they are not presumed to be Rails user IDs, and provider identity remains distinct from login identity.
- Local users, sessions, recovery codes and role mappings are not synchronized.
- Addition of `synchronization.upload` is owner-approved but absent from the runtime catalog until implementation.
- `synchronization.retry` is not upload permission.
- Bounded D4.1 implementation is owner-authorized subject to mandatory engineering reviews; no runtime behavior is implemented by this approval record.
- Production deployment is not authorized.

## Staged owner-approval gates

The owner approved all four bounded D4.1 gates on 2026-12-25. This approval authorizes the scoped implementation subject to the mandatory engineering reviews below; it does not authorize production deployment.

| Gate | Owner decision required before proceeding | Status |
|---|---|---|
| Gate 1 — Contract and authority | Exact projections; source-ID attribution and identity separation; offline appointment confirmation and visible rejection; transactional provider-overlap rules; aggregate-scoped versions and conflict behavior | APPROVED (D4.0.14) |
| Gate 2 — Security and schema | Device/facility contract; dedicated `synchronization.upload`; retry semantics; entity permissions and minimum role grants | APPROVED (D4.0.14); exact migration/grant review remains mandatory |
| Gate 3 — Reliability and recovery | Initial 30-day receipt/cursor retention; older-retry reconciliation; cursor expiry/resnapshot; preservation of pending changes and unresolved conflicts; aggregate atomicity | APPROVED (D4.0.14) |
| Gate 4 — D4.1 implementation authorization | Bounded vertical slice within the approved scope and after relevant engineering reviews | AUTHORIZED WITH ENGINEERING CONDITIONS (D4.0.14) |

### Mandatory engineering reviews before implementation advances

- Contract review of concrete projection/API details, source identity mapping, appointment lifecycle/interval semantics and aggregate-scoped version handling.
- Security/schema review of the rechecked permission catalog, exact minimum role grants, migration design and authorization tests. `synchronization.retry` must never grant upload.
- Reliability/data-integrity review and focused tests for transactional provider-overlap prevention, aggregate atomicity, old-retry reconciliation, cursor expiry/resnapshot, and preservation of pending changes and unresolved conflicts.
- Acceptance tests for offline appointment pending status, visible rejected-slot conflicts, permission enforcement and supported recovery boundaries. Resolve findings before advancing the affected implementation stage.
- Production deployment requires a separate owner authorization and is not included in D4.0.14.

## D4.1 technical readiness recommendations

| Gate | Recommendation | Approval status | Blocks D4.1 |
|---|---|---|---|
| Provider projection | Reuse UUIDv7 provider ID; optional Rails user mapping; no permission inheritance | APPROVED (D4.0.14) | Yes |
| Patient projection | Upload/download only the approved desktop fields after engineering contract review | APPROVED (D4.0.14) | Yes |
| Appointment projection | Upload parent plus append-only history; server slot transaction | APPROVED (D4.0.14) | Yes |
| MRN collisions | Central allocate/reconcile; preserve original patient identity; audited reassignment | APPROVED (D4.0.14) | Yes |
| Idempotency | Store canonical key hash, scope, device/hospital/user and original results | APPROVED (D4.0.14) | Yes |
| Retry recovery | Start with 30-day receipts; reconcile older retries without blind replay | APPROVED (D4.0.14) | Yes |
| Cursor/resnapshot | Start with 30-day history; preserve pending changes/conflicts and resnapshot explicitly on expiry | APPROVED (D4.0.14) | Yes |
| Appointment authority | Pending offline creation; Rails transactional interval-overlap enforcement and visible rejection conflicts | APPROVED (D4.0.14) | Yes |
| User attribution | Preserve desktop actor IDs as source identifiers; never equate them to Rails IDs | APPROVED (D4.0.14) | Yes |
| Upload permission | Add `synchronization.upload` with minimum role grants after mandatory migration/security review; retry remains distinct | APPROVED (D4.0.14) | Yes |
| Device registration | Add stable server device registry and hospital assignment contract | APPROVED (D4.0.14) | Yes |
| Conflict UI | Implement human-review authorization and resolution workflow | APPROVED (D4.0.14) | Yes |

## D4.0.8 final owner decision pack

The complete owner-readable pack is [D4.1 Owner Decisions](synchronization-d4.1-owner-decisions.md).

### Already approved D4.0 direction

The approved scope, Rails hospital authority, version separation, sensitive-patient safety, MRN central authority, batch atomicity, append-only appointment history and local-only authentication/RBAC remain unchanged.

### Technically recommended D4.1 decisions

- Synchronize only the verified desktop patient/provider/appointment/history fields.
- Never silently merge sensitive patient fields or uncertain patient identities.
- Use a server-owned device registry and active/revoked epoch lifecycle.
- Keep provider identity separate from Rails login identity.
- Use `synchronization.read` and `synchronization.conflict_resolution` for the operations already in the runtime catalog.
- Recommend 30-day idempotency receipt retention and 30-day bounded cursor retention, with an explicit resnapshot after cursor expiry.
- Resolve conflicts only through authorized human review or an explicitly allowlisted merge.

### Decisions still awaiting explicit owner approval

- Exact Rails patient and appointment projection fields and types.
- Central MRN reassignment workflow.
- Device registration, reactivation, reassignment and confirmation policy.
- Optional provider-to-user mapping schema.
- Addition of `synchronization.upload` and minimum role grants.
- 30-day idempotency and cursor/resnapshot retention periods.
- Conflict-resolution UI and resolver authority.

The list above records the D4.0.8 status only. The D4.1 final proposal and its bounded owner gates were approved later under D4.0.14; engineering reviews and production deployment authorization remain outstanding as stated below.

### D4.1 implementation blockers

This was the D4.0.8 status. The owner resolved the approval blockers in D4.0.14; implementation remains subject to the mandatory engineering reviews recorded in the current staged-gates section.

## D4.0.10 desktop evidence reconciliation

The D4.0.9 report at `/home/shyam/Projects/hospital_management/docs/synchronization-desktop-cross-check.md` was unavailable. It must be transferred or supplied before its exact report contents can be treated as source evidence. The reconciliation [D4.0.10 Reconciliation](synchronization-d4.0.10-reconciliation.md) uses the task-supplied findings and the committed desktop assessment only.

Status classification:

- **Already approved:** initial entity scope, Rails central hospital authority, version separation, sensitive patient safety, MRN central authority, batch aggregate atomicity, append-only appointment history and local-only authentication/RBAC.
- **Recommended, awaiting approval:** exact provider/patient/appointment projections, slot/lifecycle behavior, device lifecycle, optional provider mapping, human conflict resolution, 30-day receipt/cursor retention and resnapshot.
- **Blocked by missing report evidence:** only the exact D4.0.9 report-specific findings not restated in this reconciliation; no report-specific finding is invented.
- **Requires additional owner decision:** MRN reassignment; upload permission and role grants; device reassignment/reactivation; exact Rails schemas; retention periods; conflict UI/resolver authority.

The 44-table desktop evidence, UUIDv7 IDs, integer local versions, singleton facility/device state, local counters, exact slots, append-only history and outbox behavior do not change the approved multi-desktop architecture. D4.1 remains blocked.

The preceding status is historical to D4.0.10. The D4.0.14 decision later approved the bounded proposal and authorized implementation subject to engineering reviews.

## D4.0.11 final desktop evidence

The D4.0.9 report was transferred and fully verified:

- 523 lines
- 28,651 bytes
- SHA-256 `bd5eafd187a64e17ac059cebb08eca076b08d098a253591f906c44774ad1a65d`

Its findings do not approve pending D4.1 decisions. They confirm additional contract gaps: desktop `change_log.version` is not a server three-version model, local counters cannot coordinate devices, and facility/device/pull/server-ack state is missing.

The complete reconciliation is [D4.0.11 Final Reconciliation](synchronization-d4.0.11-final-reconciliation.md). At D4.0.11, `PROPOSED`/awaiting-owner rows remained unapproved and D4.1 was not ready; D4.0.14 subsequently superseded that status.

## D4.1 final owner approval proposal

The concise owner-facing recommendation is [D4.1 Final Owner Approval Proposal](synchronization-d4.1-final-owner-approval.md).

It recommends safe defaults for the remaining projections, MRN, device lifecycle, provider mapping, upload permission and grants, receipt/cursor retention, conflict authority, pull/replay, versions and aggregate atomicity.

At the time of this D4.0.12 proposal, no owner approval had been recorded. That status was superseded by the D4.0.14 decision below.

## D4.0.13 proposal amendment

At the time of the D4.0.13 amendment, no new approval had been recorded. The subsequent D4.0.14 owner decision is recorded below.

## D4.0.14 explicit owner approval

- **Decision:** Approve the amended D4.1 Final Owner Approval Proposal and its recommendations/safety boundaries for the bounded synchronization vertical slice.
- **Approval date:** 2026-12-25.
- **Approved document:** [D4.1 Final Owner Approval Proposal](synchronization-d4.1-final-owner-approval.md).
- **Exact approved revision:** SHA-256 `4e2840a6cc703e8168ef79f146bbf7866836cc28f7eb0ba8ab18d649065e2b12`, captured from the proposal content as submitted for approval before this approval record was appended.
- **Owner gates:** Gates 1–3 are approved; Gate 4 is authorized with the mandatory engineering conditions above.
- **Scope limits:** Multiple desktop devices per hospital, offline-first desktop behavior, Rails central synchronization authority, independent local authentication/RBAC, and all approved scope exclusions remain in force. Audit/access synchronization and deferred clinical domains remain out of scope.
- **Deployment:** Production deployment is not authorized.
- **Task boundary:** This entry records approval only. No implementation, migration, permission change, commit or push was made.

## D4.1.1-R2 owner approval and review record — 2026-12-25

### Proposal fingerprints and governing revision

- Historical pre-amendment proposal SHA-256: `4e2840a6cc703e8168ef79f146bbf7866836cc28f7eb0ba8ab18d649065e2b12`; exact approved bytes are preserved as Git blob `204602037acb82bec3e8f47bc740639a9077c725` and in the [historical revision archive](synchronization-d4.1-approved-revision-20261225.md).
- Current amended proposal revision accepted by the owner under Decision A: SHA-256 `d96f2271c079eca43962188a00479a7b7dec19f500f46fa345969561e46d2713`; exact bytes presented for this decision are preserved as Git blob `9eb10fe1fa884221c45a49a299710e851923883d` and in the [R2-approved revision archive](synchronization-d4.1-r2-approved-revision-20261225.md).
- The current proposal file, including the D4.1.1-R2 decision and review record at final verification, hashes to `95e70a171df02b25241e35642e168921862ca51fd0b7ebc92bc2265ad708ee00`. This is the post-recording file checksum, not a replacement approval fingerprint.
- Decision A expressly accepts the amended current revision, including post-fingerprint amendments, as the governing specification. The new approval is distinct from and does not replace the historical fingerprint. This record is appended after the accepted current revision; the complete resulting file therefore has a different digest.

### Four explicit owner decisions

All four decisions below were explicitly approved by the owner on **2026-12-25**:

**Decision A — Governing proposal**

> The current amended D4.1 final owner proposal is the governing specification. Its current document revision is accepted, including amendments made after the originally approved fingerprinted revision.

**Decision B — Facility provisioning**

> Facilities are provisioned centrally by the server. Device registration may omit a facility assignment. If a facility is supplied, it must belong to the selected hospital. Desktop clients cannot create facilities or choose another hospital's facility.

**Decision C — Device revocation/reactivation**

> Revocation remains terminal in D4.1.1. No reactivation is added to the existing D4.1.1 workflow. Any future reactivation requires separate explicit owner approval, a new security epoch, and auditable evidence. Do not silently change the existing revocation behavior.

**Decision D — Engineering gates**

> All remaining contract, security/schema, reliability/concurrency, CI, and migration rollback reviews must pass before D4.1.2 implementation begins.

These decisions reconcile the prior pending owner questions. They do not authorize D4.1.2 or any future implementation.

### D4.1.1 engineering review status

| Review | Result |
|---|---|
| API contract | **Not passed:** registration accepts allowlisted query parameters through merged Rails params although OpenAPI defines a JSON request body. Low severity; proposed correction is body-only attribute extraction/validation plus a request spec. OpenAPI lint also fails on listed document issues. |
| Security/schema | **Passed:** forced RLS, expected policies, non-superuser roles, least-privilege facility/device grants, database constraints, query-cache isolation regression, tenant tests and audit atomicity verified. |
| Reliability/concurrency | **Passed:** duplicate registration and activation specs pass; disposable concurrent activation/revocation ended revoked with consistent audit records; pending/revoked/stale-epoch/inactive-facility checks fail closed. |
| GitHub Actions CI | **Outstanding/failed:** run [51726559981](https://github.com/shyamsarkar/hospital_management_web/actions/runs/51726559981) failed in Ruby setup before database setup or tests because `ruby-version` is a path interpreted as an engine under the backend working directory. Proposed correction: use `ruby-version-file: backend/.ruby-version` or an explicit version. No successful run is claimed. |
| Migration rollback | **Passed:** isolated PostgreSQL 16.11 rollback guard preserved one facility and one device row when refusing rollback; empty rollback succeeded and migration reapplied. |
| OpenAPI validation | **Not passed:** YAML parsing and local references resolve, but Redocly reports three errors (no `servers`, `nullable` invalid under 3.1, missing security declaration for CSRF bootstrap) and two warnings (license and 4xx response). Corrections are recorded in the current proposal review record. |

### D4.1.2 gate

D4.1.2 remains blocked. Correct the API/OpenAPI findings, obtain a successful GitHub Actions run, and pass all remaining Decision D reviews before requesting any separate D4.1.2 implementation authorization.

The separate draft `backend/docs/openapi-sync-v1.yaml` also fails Redocly lint (missing `servers`, OpenAPI 3.1-incompatible `nullable` on `base_server_version`, and missing-license warning). It is explicitly a draft and no synchronization endpoint is implemented.

## D4.1.1-R3 API contract, OpenAPI and CI reconciliation — 2026-12-25

This review updates the engineering-gate evidence only. It does not alter the four D4.1.1-R2 owner decisions, replace either proposal fingerprint, authorize production deployment, or authorize D4.1.2.

| Gate | R3 result |
|---|---|
| API registration contract | **Passed:** `DevicesController` reads permitted attributes only from the JSON body, requires `application/json`, rejects registration attributes in query parameters and rejects unknown body fields. Malformed JSON returns a documented 400 envelope. Authorization, hospital context, RLS, ownership and lifecycle code were preserved. |
| OpenAPI | **Passed:** both OpenAPI 3.1 YAML files parse and their local references resolve. Redocly lint passes with no unignored findings. The only narrow ignore is Redocly's `operation-4xx-response` heuristic for `/api/v1/auth/csrf`, a no-input token-bootstrap operation with no client 4xx path; no unimplemented error response was invented. |
| GitHub Actions CI | **Outstanding:** `.github/workflows/backend-ci.yml` now relies on the documented `ruby/setup-ruby` version-file discovery with `working-directory: backend`, reading `backend/.ruby-version` (`ruby-4.0.1`). It retains distinct migration/runtime credentials and the existing PostgreSQL/RLS checks. The only recorded run, [51726559981](https://github.com/shyamsarkar/hospital_management_web/actions/runs/51726559981), failed during Ruby setup before database setup/tests. The corrected workflow has not run. It is triggered only by push/pull request, and no push was made. |
| Regression tests | **Passed locally:** focused device request specs 17 examples/0 failures; full RSpec 58 examples/0 failures (two deprecation warnings from existing `:unprocessable_entity` matchers in `auth_spec.rb`); RuboCop 62 files/no offenses. Workflow YAML parsed and `git diff --check` passed. |

The five new request cases cover query-only registration input, query attributes alongside a valid JSON body, malformed JSON, non-JSON content type, and invalid field types. Existing unknown-body-field, tenant isolation, query-cache, lifecycle, audit and database-constraint cases remain in the passing suite.

**D4.1.1 disposition:** API and OpenAPI findings are resolved. D4.1.1 is not accepted as a completed engineering/review milestone while the corrected GitHub Actions run remains outstanding. D4.1.2 remains blocked; this task did not start it.
