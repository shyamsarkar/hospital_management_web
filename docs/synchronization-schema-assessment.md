# D4.0.1 Synchronization Schema Assessment

**Assessment date:** 2026-12-25  
**Scope:** Desktop repository only; read-only inspection of the existing implementation.  
**Sync scope from current architecture:** Desktop -> Rails one-way push, restore and pull replay are planned but not implemented. This report does not implement synchronization or change schema.

## 1. Database and migration evidence

The desktop database is SQLCipher SQLite. The runtime applies 14 forward-only migrations from `0001_init.sql` through `0014_granular_rbac.sql`, tracked by a runtime-created `schema_migrations(version INTEGER PRIMARY KEY, name TEXT NOT NULL, applied_at TEXT)` table. The latest known schema is v14.

Database evidence:

- SQLCipher key: 256-bit key in the OS keyring (`sqlcipher-db-key`).
- WAL mode, synchronous FULL, foreign keys ON, 5-second busy timeout, secure_delete ON, and temp_store MEMORY.
- Read-only connections use `PRAGMA query_only = ON`.
- Writer connection uses a dedicated single-writer thread.
- Unix database directories are `0700` and DB/WAL/SHM/backup files are `0600`.
- There is no `tenant_id` column in the desktop migrations.
- Local facility context is a singleton `facility_profile(id = 1)`.
- Desktop database IDs are predominantly UUIDv7 text primary keys.
- Human-facing codes (MRN, appointment, consultation, prescription, lab, dispense, invoice, receipt, admission) are separate unique text fields allocated from singleton counters.

Source: [migrations.rs](../crates/hms-core/src/db/migrations.rs), [connection.rs](../crates/hms-core/src/db/connection.rs), [key.rs](../crates/hms-core/src/db/key.rs), [migrations/](../crates/hms-core/migrations/).

## 2. Migration inventory

| Version | Migration | Main additions |
|---|---|---|
| 1 | `0001_init.sql` | `app_metadata` |
| 2 | `0002_patients_and_outbox.sql` | `patients`, `change_log` |
| 3 | `0003_foundation_audit_sync.sql` | `facility_profile`, `device_state`, `sync_cursors`, `sync_conflicts`, `audit_logs`, `patient_access_logs`, RBAC tables, patient/outbox extensions |
| 4 | `0004_patient_mrn_and_profile.sql` | `mrn_counters`, patient clinical profile columns |
| 5 | `0005_providers_and_appointments.sql` | `providers`, `appointment_counters`, `appointments`, `appointment_history` |
| 6 | `0006_local_auth_sessions.sql` | Local session token digests, expiry/activity columns, username and session indexes |
| 7 | `0007_auth_recovery_codes.sql` | `auth_recovery_codes` |
| 8 | `0008_consultations.sql` | Counters, `consultations`, append-only `consultation_amendments` |
| 9 | `0009_prescriptions.sql` | Counters, `prescriptions`, `prescription_items` |
| 10 | `0010_laboratory.sql` | Counters, `lab_orders`, `lab_order_items` |
| 11 | `0011_pharmacy.sql` | `pharmacy_items`, `pharmacy_batches`, dispense counters, `dispense_records`, `dispense_items` |
| 12 | `0012_billing.sql` | Invoice/receipt counters, `invoices`, `invoice_items`, `payments` |
| 13 | `0013_ipd.sql` | Admission counters, `wards`, `beds`, `admissions`, append-only `bed_transfers` |
| 14 | `0014_granular_rbac.sql` | Fine-grained module permissions and role mappings |

## 3. Effective database table inventory

The migrations create 44 application tables. Adding runtime `schema_migrations` gives 45 effective schema tables.

Types and constraints below reflect the migration SQL. `TEXT PRIMARY KEY` means a UUID or stable text identifier except where explicitly a code/key. `INTEGER PRIMARY KEY` is a singleton/counter or local sequence. Foreign-key enforcement is enabled at runtime.

### Local metadata and synchronization

| Table | Columns and types | Primary/relationships and lifecycle |
|---|---|---|
| `schema_migrations` | `version INTEGER PRIMARY KEY`, `name TEXT NOT NULL`, `applied_at TEXT NOT NULL` | Runtime migration ledger |
| `app_metadata` | `key TEXT PRIMARY KEY`, `value TEXT NOT NULL`, `updated_at TEXT NOT NULL` | Local key/value metadata; device epoch, central server config, and local configuration data |
| `facility_profile` | `id INTEGER PRIMARY KEY CHECK(id=1)`, `name TEXT`, `code TEXT`, `address TEXT`, `phone TEXT`, `timezone TEXT`, `updated_at TEXT` | Singleton local facility |
| `device_state` | `id INTEGER PRIMARY KEY CHECK(id=1)`, `device_id TEXT`, `label TEXT`, `device_epoch INTEGER`, `sync_enabled INTEGER`, `connectivity_state TEXT`, `last_synced_seq INTEGER`, `last_synced_at TEXT`, `last_attempt_at TEXT`, `last_error_code TEXT`, `last_error_message TEXT`, `consecutive_failures INTEGER`, `next_retry_at TEXT`, `stale_epoch_halted INTEGER`, `revoked_halted INTEGER`, `updated_at TEXT` | Singleton local sync state |
| `sync_cursors` | `stream_name TEXT PRIMARY KEY`, `cursor_value TEXT`, `last_seq INTEGER`, `updated_at TEXT` | Proposed future pull/replay stream cursor |
| `change_log` | `seq INTEGER PRIMARY KEY AUTOINCREMENT`, `event_id TEXT UNIQUE`, `device_epoch INTEGER`, `entity_type TEXT`, `entity_id TEXT`, `version INTEGER`, `schema_version INTEGER`, `payload_json TEXT`, `deleted INTEGER`, `payload_sha256 TEXT`, `occurred_at TEXT`, `synced_at TEXT`, `status TEXT`, `retry_count INTEGER`, `last_error_code TEXT`, `next_attempt_at TEXT`, `batch_id TEXT` | Existing sync outbox; monotonic local cursor and idempotency fields |
| `sync_conflicts` | `id TEXT PRIMARY KEY`, `entity_type TEXT`, `entity_id TEXT`, `local_version INTEGER`, `remote_version INTEGER`, `local_payload_json TEXT`, `remote_payload_json TEXT`, `status TEXT`, `resolution_note TEXT`, `detected_at TEXT`, `resolved_at TEXT`, `resolved_by_user_id TEXT` | Local conflict evidence; status has open/resolved variants |

### Patients and providers

| Table | Columns and types | Primary/relationships and lifecycle |
|---|---|---|
| `patients` | `id TEXT PRIMARY KEY`, `full_name TEXT`, `phone TEXT`, `date_of_birth TEXT`, `sex TEXT`, `version INTEGER`, `deleted INTEGER`, `created_at TEXT`, `updated_at TEXT`, plus `mrn`, `address`, `emergency_contact`, `notes`, `created_by_user_id`, `updated_by_user_id`, `blood_group`, `allergies`, `id_type`, `id_reference`, `consent_recorded_at`, `consent_note` | Clinical master record; soft-delete `deleted=1`; active-MRN uniqueness |
| `mrn_counters` | `id INTEGER PRIMARY KEY CHECK(id=1)`, `next_seq INTEGER`, `updated_at TEXT` | Singleton local auto-MRN sequence |
| `providers` | `id TEXT PRIMARY KEY`, `code TEXT`, `full_name TEXT`, `specialty TEXT`, `phone TEXT`, `active INTEGER`, `version INTEGER`, `created_at TEXT`, `updated_at TEXT` | Doctor/clinician master; active code uniqueness |
| `patient_access_logs` | `id TEXT PRIMARY KEY`, `patient_id TEXT -> patients(id)`, `actor_user_id TEXT`, `actor_role TEXT`, `access_type TEXT`, `occurred_at TEXT` | Append-only view/update/soft-delete/export access trail |

### Scheduling

| Table | Columns and types | Primary/relationships and lifecycle |
|---|---|---|
| `appointment_counters` | `id INTEGER PRIMARY KEY CHECK(id=1)`, `next_seq INTEGER`, `updated_at TEXT` | Singleton appointment code sequence |
| `appointments` | `id TEXT PRIMARY KEY`, `appointment_code TEXT UNIQUE`, `patient_id -> patients(id)`, `provider_id -> providers(id)`, `appointment_date TEXT`, `start_time TEXT`, `start_minute INTEGER`, `duration_minutes INTEGER`, `timezone TEXT`, `appointment_type TEXT`, `reason TEXT`, `notes TEXT`, `status TEXT`, `cancellation_reason TEXT`, `cancelled_at TEXT`, `version INTEGER`, `deleted INTEGER`, `created_by_user_id TEXT`, `updated_by_user_id TEXT`, `created_at TEXT`, `updated_at TEXT` | Status-managed and soft-delete capable; exact-slot uniqueness guards |
| `appointment_history` | `id TEXT PRIMARY KEY`, `appointment_id -> appointments(id)`, `action TEXT`, from/to status/date/time fields, `note TEXT`, `actor_user_id TEXT`, `actor_role TEXT`, `occurred_at TEXT` | Append-only appointment timeline |

### Clinical records

| Table | Columns and types | Primary/relationships and lifecycle |
|---|---|---|
| `consultation_counters` | `id INTEGER PRIMARY KEY CHECK(id=1)`, `next_seq INTEGER`, `updated_at TEXT` | Singleton consultation code sequence |
| `consultations` | `id TEXT PRIMARY KEY`, `encounter_code TEXT UNIQUE`, `patient_id -> patients(id)`, `provider_id -> providers(id)`, `appointment_id -> appointments(id)`, `encounter_date TEXT`, `status TEXT`, integer vitals, chief complaint and clinical narrative fields, signatures/void fields, `version INTEGER`, `deleted INTEGER`, actor fields, timestamps | Sensitive medical-record aggregate; draft/signed/amended/voided status |
| `consultation_amendments` | `id TEXT PRIMARY KEY`, `consultation_id -> consultations(id)`, `action TEXT`, `reason TEXT`, `snapshot_json TEXT`, `actor_user_id TEXT`, `actor_role TEXT`, `occurred_at TEXT` | Append-only signed/amended/voided clinical snapshots |

### Prescriptions

| Table | Columns and types | Primary/relationships and lifecycle |
|---|---|---|
| `prescription_counters` | `id INTEGER PRIMARY KEY CHECK(id=1)`, `next_seq INTEGER`, `updated_at TEXT` | Singleton prescription code sequence |
| `prescriptions` | `id TEXT PRIMARY KEY`, `prescription_code TEXT UNIQUE`, `patient_id -> patients(id)`, `provider_id -> providers(id)`, `consultation_id -> consultations(id)`, dates/advice/diagnosis, `status TEXT`, issued/dispensed/cancellation fields, `version INTEGER`, `deleted INTEGER`, actor fields, timestamps | Sensitive prescription aggregate; draft/issued/dispensed/cancelled |
| `prescription_items` | `id TEXT PRIMARY KEY`, `prescription_id -> prescriptions(id) ON DELETE CASCADE`, `sort_order INTEGER`, medication, strength, form, dosage, frequency, duration, route, quantity, instructions | Child aggregate row; no independent deletion lifecycle |

### Laboratory

| Table | Columns and types | Primary/relationships and lifecycle |
|---|---|---|
| `lab_order_counters` | `id INTEGER PRIMARY KEY CHECK(id=1)`, `next_seq INTEGER`, `updated_at TEXT` | Singleton lab code sequence |
| `lab_orders` | `id TEXT PRIMARY KEY`, `order_code TEXT UNIQUE`, `patient_id -> patients(id)`, `provider_id -> providers(id)`, `consultation_id -> consultations(id)`, date/priority/status/specimen/result timestamps/notes/cancellation fields, `version INTEGER`, `deleted INTEGER`, actor fields, timestamps | Sensitive lab order aggregate |
| `lab_order_items` | `id TEXT PRIMARY KEY`, `lab_order_id -> lab_orders(id) ON DELETE CASCADE`, `sort_order INTEGER`, test name/code/result/unit/reference/flag/result notes | Child aggregate row; no independent lifecycle |

### Pharmacy

| Table | Columns and types | Primary/relationships and lifecycle |
|---|---|---|
| `pharmacy_items` | `id TEXT PRIMARY KEY`, `code TEXT`, `name TEXT`, `strength TEXT`, `form TEXT`, `unit TEXT`, `unit_price_paise INTEGER`, `active INTEGER`, `version INTEGER`, timestamps | Desktop/inventory master; active code uniqueness |
| `pharmacy_batches` | `id TEXT PRIMARY KEY`, `item_id -> pharmacy_items(id)`, `batch_number TEXT`, `expiry_date TEXT`, `quantity_on_hand INTEGER`, `unit_cost_paise INTEGER`, `unit_price_paise INTEGER`, timestamps | Stock state; unique `(item_id,batch_number)` |
| `dispense_counters` | `id INTEGER PRIMARY KEY CHECK(id=1)`, `next_seq INTEGER`, `updated_at TEXT` | Singleton dispense code sequence |
| `dispense_records` | `id TEXT PRIMARY KEY`, `dispense_code TEXT UNIQUE`, `patient_id -> patients(id)`, `prescription_id -> prescriptions(id)`, date/total/notes/status/void fields, `version INTEGER`, `deleted INTEGER`, actor fields, timestamps | Sensitive transaction; completed/voided |
| `dispense_items` | `id TEXT PRIMARY KEY`, `dispense_id -> dispense_records(id) ON DELETE CASCADE`, `batch_id -> pharmacy_batches(id)`, `item_id -> pharmacy_items(id)`, medication/batch/quantity/price/line total | Child financial/inventory transaction |

### Billing

| Table | Columns and types | Primary/relationships and lifecycle |
|---|---|---|
| `invoice_counters` | `id INTEGER PRIMARY KEY CHECK(id=1)`, `next_seq INTEGER`, `updated_at TEXT` | Singleton invoice code sequence |
| `receipt_counters` | `id INTEGER PRIMARY KEY CHECK(id=1)`, `next_seq INTEGER`, `updated_at TEXT` | Singleton receipt code sequence |
| `invoices` | `id TEXT PRIMARY KEY`, `invoice_code TEXT UNIQUE`, `patient_id -> patients(id)`, `provider_id -> providers(id)`, date, integer-paise totals/paid amount, status/notes/void fields, `version INTEGER`, `deleted INTEGER`, actor fields, timestamps | Sensitive financial aggregate; draft/issued/partially paid/paid/voided |
| `invoice_items` | `id TEXT PRIMARY KEY`, `invoice_id -> invoices(id) ON DELETE CASCADE`, `sort_order INTEGER`, description, quantity, unit price paise, line total paise | Child financial aggregate |
| `payments` | `id TEXT PRIMARY KEY`, `receipt_code TEXT UNIQUE`, `invoice_id -> invoices(id)`, amount paise, method, reference, date/status/void fields, actor, timestamp | Sensitive financial transaction |

### IPD

| Table | Columns and types | Primary/relationships and lifecycle |
|---|---|---|
| `admission_counters` | `id INTEGER PRIMARY KEY CHECK(id=1)`, `next_seq INTEGER`, `updated_at TEXT` | Singleton admission code sequence |
| `wards` | `id TEXT PRIMARY KEY`, `code TEXT`, `name TEXT`, `ward_type TEXT`, `floor TEXT`, `daily_rate_paise INTEGER`, `active INTEGER`, `version INTEGER`, timestamps | Hospital master data |
| `beds` | `id TEXT PRIMARY KEY`, `ward_id -> wards(id)`, `bed_number TEXT`, `status TEXT`, `active INTEGER`, `version INTEGER`, timestamps | Occupancy master; unique `(ward_id, bed_number)` |
| `admissions` | `id TEXT PRIMARY KEY`, `admission_code TEXT UNIQUE`, `patient_id -> patients(id)`, `provider_id -> providers(id)`, `ward_id -> wards(id)`, `bed_id -> beds(id)`, admission/discharge dates and timestamps, reason/diagnosis/discharge summary, status/cancellation fields, `version INTEGER`, `deleted INTEGER`, actor fields, timestamps | Sensitive clinical transaction; admitted/discharged/cancelled |
| `bed_transfers` | `id TEXT PRIMARY KEY`, `admission_id -> admissions(id)`, `action TEXT`, from/to ward/bed IDs, `reason TEXT`, `actor_user_id TEXT`, `actor_role TEXT`, `occurred_at TEXT` | Append-only admit/transfer/discharge/cancel history |

### Authorization and audit

| Table | Columns and types | Primary/relationships and lifecycle |
|---|---|---|
| `roles` | `code TEXT PRIMARY KEY`, `name TEXT`, `description TEXT` | Local role catalog |
| `permissions` | `code TEXT PRIMARY KEY`, `description TEXT` | Local permission catalog |
| `role_permissions` | composite primary key `role_code -> roles(code)`, `permission_code -> permissions(code)` | Local role-to-permission mapping; cascading deletion |
| `local_users` | `id TEXT PRIMARY KEY`, `username TEXT UNIQUE`, `full_name TEXT`, `role_code -> roles(code)`, `password_hash TEXT`, `active INTEGER`, failed-login/lock fields, `last_online_auth_at TEXT`, timestamps, `password_changed_at TEXT` | Local account and Argon2id password hash; no central identity in schema |
| `local_sessions` | `id TEXT PRIMARY KEY`, `user_id -> local_users(id)`, `device_id TEXT`, `session_mode TEXT`, authentication/expiry/activity/revocation fields, `token_sha256 TEXT` | Raw session token is only in OS keyring; SQLite holds SHA-256 digest |
| `auth_recovery_codes` | `id TEXT PRIMARY KEY`, `user_id -> local_users(id) ON DELETE CASCADE`, `code_hash TEXT`, `used_at TEXT`, `created_at TEXT` | Argon2id recovery code hashes; single-use |
| `audit_logs` | `id TEXT PRIMARY KEY`, `actor_user_id TEXT`, `actor_role TEXT`, `device_id TEXT`, `action TEXT`, `resource_type TEXT`, `resource_id TEXT`, `operation_id TEXT`, `summary_json TEXT`, `occurred_at TEXT` | Append-only through SQLite abort triggers |

## 4. Relationship summary

- Patient is the central clinical relationship anchor: appointments, consultations, prescriptions, lab orders, dispense records, invoices, payments, admissions, access logs, and clinical audit records reference it.
- Provider/doctor is optional for appointments, consultations, prescriptions, lab orders, invoices, and admissions.
- Appointment can feed a consultation.
- Consultation can feed prescriptions and lab orders.
- Prescription can feed dispense records.
- Lab order has consultation as an optional source relationship.
- Pharmacy batch/item relationships support stock and dispense events.
- Invoice has child invoice items and independent payment records.
- Ward contains beds; admission binds a patient, provider, ward, and bed.
- Append-only `appointment_history`, `consultation_amendments`, `bed_transfers`, `audit_logs`, and `patient_access_logs` preserve lifecycle evidence.
- Counter tables are singleton local allocation state for human-readable codes.
- There are no departments or department tables. Staff/clinicians are represented by `providers` and local `local_users`; there is no table linking a department to a provider or patient workflow.

## 5. Implemented clinical and operational workflows

| Workflow/entity | Implemented create | Update/state | Delete behavior |
|---|---|---|---|
| Patients | Full registration, MRN, profile, allergies, consent | Optimistic-concurrency update | Soft-delete only |
| Providers/doctors | Create provider/clinician | Update provider | No hard-delete; `active=0` intended deactivation |
| Appointments | Create/reschedule/cancel/status transitions | History append on lifecycle change | Status/cancel; `deleted=1` where used |
| Consultations/medical records | Create draft, update draft, sign, amend, void | Append-only amendments/snapshots | Status-managed; no hard-delete |
| Prescriptions | Create, update draft, issue, cancel | Line items stored as aggregate | Cancel status; no hard-delete |
| Laboratory | Create order, collect specimen, enter results, verify, cancel | Item-level results on parent order | Cancel status; no hard-delete |
| Pharmacy | Create item, add batch, dispense | Batch stock decrement, void dispense/restock | Item active state; dispense void/status |
| Billing | Create/issue invoice, record/void payment, void invoice | Integer-paise totals, paid amount | Void status; no hard-delete |
| IPD | Create ward/bed/admission; transfer; discharge; cancel | Bed occupancy transitions and append-only transfer history | Admission/status-managed; no hard-delete |
| Daily summary/reports | SQL-backed daily summary and module exports | CSV/JSON exports | No report record table |

Actual report implementation consists of UI `ReportsCard`, daily summary, and patient/lab/pharmacy/billing/IPD exports. It does not include a report entity or stored report table.

## 6. Offline workflow and synchronization suitability

| Entity/aggregate | Offline create | Offline update | Deletion | Sensitive PHI/finance | Dependencies | Sync suitability |
|---|---|---|---|---|---|---|
| Patient | Yes | Yes | Soft-delete | Very high | None at root | Suitable, but conflict-safe merging is unresolved |
| Provider | Yes | Yes | Deactivation; no hard-delete | Moderate staff identity | None | Suitable, with provider identity mapping |
| Appointment | Yes | Reschedule/status/update | Cancel or soft-delete | High patient/schedule | Patient, provider | Suitable, requires conflict-safe slot rules |
| Appointment history | Transactionally appended | Append-only | No delete | Moderate | Appointment | Synchronize as event trail |
| Consultation | Yes | Draft/update/sign/amend/void | Status-managed | Very high | Patient, provider, optional appointment | Suitable only as versioned immutable/amended aggregate |
| Consultation amendment | Transactionally appended | Append-only | No delete | Very high | Consultation | Synchronize after parent consultation |
| Prescription | Yes | Draft/update/issue/cancel | Status-managed | Very high | Patient/provider/consultation | Suitable as aggregate with line items |
| Prescription item | With parent | Replaced as aggregate content | Cascade only from parent | High | Prescription | Not independent |
| Lab order/item | Yes | Collect/results/verify/cancel | Status-managed | Very high | Patient/provider/consultation | Sync parent and complete item set |
| Pharmacy item | Yes | Stock/catalog update | Active flag | Low to moderate | None | Suitable |
| Pharmacy batch | Yes | Quantity/price update | No hard-delete found | Operational | Pharmacy item | Requires server/Desktop stock conflict policy |
| Dispense record/items | Yes | Void/restock | Status/void | High + financial | Patient/prescription/batch/item | Not independently safe; stock must be transactional |
| Invoice/items | Yes | Issue/void | Void/status | High financial | Patient/provider | Suitable only as immutable aggregate/voiding contract |
| Payment | Yes | Void | Status/void | High financial | Invoice | Suitable as append/void event, not as mutable invoice child |
| Ward | Yes | Edit | Active flag | Low | None | Suitable master data |
| Bed | Yes | Status/version update | Active flag | Low | Ward | Synchronize as state, but live occupancy needs explicit ownership |
| Admission | Yes | Transfer/discharge/cancel | Status-managed | Very high | Patient/provider/ward/bed | Suitable as aggregate plus append-only transfer trail |
| Bed transfer | Transactionally appended | Append-only | No delete | High | Admission/ward/bed | Synchronize after admission |
| Facility profile | Yes | Yes | No delete | Moderate | None | Desktop-local unless Rails facility is central authority |
| Local users/sessions/recovery codes | Offline setup/users/sessions | Password/session lifecycle | Session revoke; account deactivate | Secrets/identity | Role tables | Local-only by default; not clinical replicated data |
| RBAC roles/permissions | Seeded locally | Database-managed | Not clinical | No PHI | Role mapping | Local-only snapshot/mapping required for offline authorization |
| Audit/access logs | Transactionally appended | Append-only | Prohibited | Some identifiers plus summaries | Actor/domain record | Replication is important; preserve append-only semantics |
| Sync outbox/conflicts/device state | Internal | Status/retry/ack | Acked rows retained until policy | Potentially payload PHI | Device/schema | Internal synchronization/control, not clinical entities |

## 7. Authorization requirements

Local authorization remains fail-closed:

- Every protected Tauri command derives `ActorContext` from a validated local session.
- Local sessions enforce 30-minute idle timeout, 12-hour absolute timeout, and 14-day offline grace.
- `check_permission()` is enforced inside `hms-core`, not just by UI hiding.
- Current local role table and 23 granular module permission codes are offline desktop codes, not a proven final Rails permission contract.
- Central Rails permissions are currently separate and do not bypass local RBAC.
- Mutations require module permissions plus active patient/relationship validation.
- Audit and patient access logs are append-only.
- Local logout, password change, account deactivation, and session revocation do not depend on Rails connectivity.

Central identity may select a hospital and provide server permissions, but it must not replace local `current_actor()` or permission checks while offline. A synchronization worker should require a local authorized actor or an audited system context only for synchronization transport, never for bypassing domain mutation rules.

## 8. Entity ownership matrix

| Entity/aggregate | Proposed ownership classification | Existing evidence and rationale |
|---|---|---|
| Patient | Desktop locally authoritative until acknowledged; shared only if Rails becomes a pull authority | Current mutations occur locally with `version` and outbox |
| Provider | Desktop locally authoritative | Local provider directory; no central device binding yet |
| Appointment | Shared, explicit conflict handling required | Cross-device slot uniqueness and concurrent reschedule risk |
| Consultation | Desktop locally authoritative until acknowledged | Signed/amended records have append-only local snapshots |
| Prescription | Desktop locally authoritative until acknowledged; server authority may be needed for controlled inventory | Strong clinical linkage and status lifecycle |
| Lab order/results | Desktop locally authoritative until acknowledged | Local lifecycle and signed/verified fields |
| Pharmacy item/batch | Shared only with inventory lease or server ack | Quantity can diverge across devices |
| Dispense record | Desktop locally authoritative until acknowledged | Stock decrement is locally transactional |
| Invoice/payment | Desktop locally authoritative until acknowledged | Financial rows should be append/void, never silently overwrite |
| Ward/bed | Shared; server/central authority only if multi-PC LAN mode exists | Live bed occupancy is a state conflict |
| Admission/bed transfer | Desktop locally authoritative until acknowledged | Append-only state trail; bed uniqueness constraints |
| Facility profile | Central server authoritative after explicit mapping; local cache until ack | Desktop one-facility singleton has no tenant identity |
| Local users/roles/sessions | Local-only | OS keyring, password hashes, local 14-day offline grace |
| Central identity/memberships | Central server authoritative | Rails login/me is verified through D3 |
| Central server config | Local-only metadata | Base URL, timeout, HTTP dev flag in SQLCipher metadata |
| Audit logs/access logs | Local append-only; proposed push replica | Audit and access tables have no update/delete triggers bypass |
| Sync outbox/conflicts/device state | Local-only control plane | Monotonic cursor and batch state are desktop-specific |

Until a Rails pull contract and conflict policy exist, the safe default remains desktop local authority for each mutation, acknowledged by outbox status, not central-authoritative replacement of local state.

## 9. Conflict-risk matrix

| Risk area | Entities | Risk | Recommended handling |
|---|---|---|---|
| Patient data loss | `patients`, appointment/consultation children | Concurrent full-record updates can overwrite demographics/allergies/consent | Field-level merge or explicit conflict; never last-write-wins for allergies/consent. Keep base and target versions |
| MRN collisions | `patients`, `mrn_counters` | Independent counters can allocate duplicate local MRNs | Central device/sequence allocation or collision reconciliation with audited MRN reassignment |
| Appointment inconsistencies | `appointments`, `appointment_history` | Duplicate/rescheduled slots or simultaneous status transitions | Compare appointment version/base_version; slot reservation must be server-acknowledged or serialized; keep event history |
| Broken appointment relationships | `consultations.appointment_id` | Appointment moved/cancelled after encounter creation | Preserve immutable relationship ID; include appointment state in payload and record incompatible-link conflict |
| Prescription conflicts | `prescriptions`, `prescription_items` | Concurrent issue/cancel/amendment or duplicate dispensing | Treat issued/cancelled/dispensed transitions as append/void lifecycle; never merge dosages silently |
| Laboratory conflicts | `lab_orders`, `lab_order_items` | Concurrent specimen/result/verification updates | Preserve event sequencing and signed/verified state; result correction should be append/amend, not overwrite |
| Duplicate billing | `invoices`, `invoice_items`, `payments` | Retry or duplicate device events could create duplicate amounts | Stable event ID/batch idempotency plus server unique `(tenant, entity_id)` and payment-specific idempotency |
| Paid/voided invoice conflict | `invoices`, `payments` | Concurrent void/payment changes can violate paid/total invariants | Server transaction or explicit conflict; keep payment and void events append-only |
| Pharmacy stock loss | `pharmacy_batches`, `dispense_items` | Dispense consumes stock concurrently; later batch status may be stale | Server-authoritative stock reservation or deterministic version check with compensating void event |
| Bed double assignment | `beds`, `admissions` | Two devices can admit to the same bed or patient | Server/central bed-lease check or post-ack conflict fencing |
| Admission lifecycle conflict | `admissions`, `bed_transfers` | Concurrent discharge/transfer/cancel can disagree | Append immutable transfer/discharge events and require explicit state resolution |
| Broken parent/child relationships | Child items | Parent outbox applied separately or in wrong order | Apply parent plus children transactionally as one aggregate, or require deterministic dependency order |
| Audit inconsistency | `audit_logs`, `patient_access_logs`, histories | Remote duplicates or remote rewrites | Audit is append-only and idempotent by stable event/audit ID; never reconcile by mutating local audit |
| Session and user revocation | `local_users`, `local_sessions`, `auth_recovery_codes` | Central revocation and local offline auth can diverge | Central identity is separate; local auth remains fail-closed using local sessions |

## 10. Existing synchronization contract

Existing in `change_log`:

- Monotonic local `seq`.
- UUIDv7 `event_id`.
- `device_epoch`.
- `entity_type`.
- `entity_id`.
- Per-event `version`.
- `schema_version`.
- Canonical `payload_json`.
- `deleted` tombstone flag.
- Lowercase SHA-256 `payload_sha256`.
- `occurred_at`.
- `synced_at`.
- Dispatch status/retry/error/batch fields.

Existing batching:

- Max 100 events.
- Max 512 KB.
- UUIDv7 batch ID.
- Device ID, epoch, sequence range, desktop schema version, batch SHA-256.
- Exact-event `in_flight` claim and partial-ack release.
- Payload checksum verification before dispatch.
- Retry/backoff and stale-epoch/auth-revoked halt states.

Existing HTTP transport is not implemented. The sync modules currently stop at the `SyncTransport` trait boundary.

## 11. Required schema additions

The following are **proposed additions**, not present in the current migrations.

### Stable synchronization identity

- Add an immutable canonical desktop record ID contract for every synchronizable entity. Existing UUIDv7 text IDs can be the stable IDs, but the contract must specify they are never reassigned or reused.
- Add server-side return/ack identifiers only in the sync envelope, not to clinical tables unless an explicit architecture decision requires projection IDs.
- Reserve stable child IDs. `prescription_items`, `lab_order_items`, `invoice_items`, `dispense_items`, `payments`, and amendment/history rows need explicit aggregate relationship semantics.

### Version and timestamps

- Existing aggregate `version` fields cover most but not all relevant tables. Add or formalize `base_version`, `remote_version`, `updated_at`, and `deleted` in the contract for every entity.
- Document server clock vs facility local wall-clock rules. Existing local date fields are local calendar dates; `created_at/updated_at/occurred_at` are UTC ISO 8601 strings.
- Proposed contract timestamps: `event_occurred_at`, `event_received_at`, `server_ack_at`, and `base_updated_at`.

### Deletion/tombstones

- Preserve existing `deleted=1` semantics for soft-deleted entities.
- For every server-applied entity, define whether a tombstone is a state transition or hard delete.
- Child deletion should be represented explicitly by the parent aggregate or an operation event; the existing `ON DELETE CASCADE` is not an outbox contract.
- Voided clinical/financial records should remain tombstoned lifecycle rows, not hard-deleted.

### Dependency ordering

- Proposed apply order:
  1. Facility/device/tenant mapping.
  2. Providers.
  3. Patients.
  4. Wards and beds.
  5. Pharmacy items and batches.
  6. Appointments.
  7. Consultations.
  8. Prescriptions.
  9. Lab orders and items.
  10. Dispense records and items.
  11. Invoices/items/payments.
  12. Admissions/bed transfers.
  13. Audit/access/history/amendment events.

The exact order must be agreed in Rails ingestion, as these are proposed contract requirements rather than existing migration dependencies.

### Outbox payload requirements

- Canonical JSON payloads should be stable, versioned, and contain complete aggregate dependencies or explicit child IDs.
- Include `entity_id`, `base_version`, `operation`, `occurred_at`, `actor_id`, `deleted`, and full relevant field set. These exact proposed fields are not all present in the current payload implementations.
- Keep payload schema version explicit per entity, not only per batch.
- Include aggregate child snapshots or deterministic child operations.
- Include no bearer tokens, recovery codes, password hashes, keyring values, or raw user passwords.
- Audit payloads should remain non-PHI as required by the current design.

### Local transactional apply

- Rails replay must apply parent and child rows in one SQLite transaction.
- Replay must validate stable IDs and foreign keys before commit.
- Replay must be idempotent by event ID and batch ID.
- Replay must verify payload SHA-256 if checksums are retained.
- Applied replay must update `sync_cursors` and outbox state consistently.
- Clinical/financial replay must never bypass the append-only triggers or hard-delete existing rows.

## 12. Proposed synchronization dependency order

The proposed server acknowledgment/dependency graph is:

1. `facility_profile` and device activation mapping.
2. `providers`.
3. `patients`.
4. `wards` and `beds`.
5. `pharmacy_items` and `pharmacy_batches`.
6. `appointments`.
7. `consultations` and `consultation_amendments`.
8. `prescriptions` and `prescription_items`.
9. `lab_orders` and `lab_order_items`.
10. `dispense_records` and `dispense_items`.
11. `invoices`, `invoice_items`, and `payments`.
12. `admissions` and `bed_transfers`.
13. `audit_logs`, `patient_access_logs`, and append-only histories.

Counter tables (`*_counters`, `mrn_counters`) are local allocation state and should not be transmitted as independent clinical entities. Rails should allocate or map server IDs only when explicitly required; otherwise stable local UUIDs remain the contract identifiers.

## 13. Open questions for Rails architecture

1. Is v1 strictly one-way push or will Rails supply incremental pull replay?
2. How are desktop UUID IDs mapped to Rails primary keys or replicated-record IDs?
3. Which entities are central-authoritative, and which remain desktop-authoritative until acknowledged?
4. What is the base/version/conflict contract for Rails `replicated_records`?
5. How are hospital/facility identity and device epochs derived for the desktop?
6. How are provider identity and local user identity mapped to Rails members/users?
7. How are departments represented, if at all, when provider records are synchronized?
8. How are central permission codes mapped to the 23 local offline permission codes?
9. How are active bed reservations and pharmacy stock quantities reconciled?
10. Are invoice, payment, prescription, lab result, consultation, and discharge state transitions server-controlled or append-only events?
11. How are child/aggregate payloads applied atomically and validated against foreign dependencies?
12. Which audit and patient-access events are part of the push contract?
13. What tombstone fields and void semantics does Rails require?
14. How are human-readable code counters and uniqueness collisions reconciled?
15. How are restore replay and outbox replay ordered relative to preexisting local SQLite state?
16. What is the conflict-resolution authority and UI workflow once pull sync is approved?
17. Does one facility/one PC remain the v1 operational model, or will a future LAN/multi-PC contract require split state ownership?

## 14. Inspection conclusion

The implementation has a substantial offline clinical and financial schema, a robust outbox, append-only audit and history tables, local RBAC, and central identity integration. It does not yet have a connected HTTP sync transport or a Rails-projection contract.

The highest-priority synchronization contract decisions are:

- Aggregate payload completeness for child entities.
- Base/version and conflict behavior.
- Parent/dependency ordering.
- Stable ID and hospital/tenant mapping.
- Stock and bed concurrency ownership.
- Append/void lifecycle semantics for financial and clinical records.
- Clear separation of local-only authentication/RBAC/control tables from synchronized clinical entities.

