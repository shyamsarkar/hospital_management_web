# Module: Devices and licensing

**Purpose:** View registered desktop devices, their assignment/health metadata and supported revocation/licensing status.

**Allowed roles:** Tenant administrators with device/license permissions; platform access only where separately specified.

**Screens:** Device list/detail with assigned user, hospital/facility, OS/app version, status, epoch and last seen; revoke/deactivate flow; license and offline-grace view; activation-code generation only if contracted.

**API dependency:** Proposed `GET /api/v1/devices`, `POST /devices/:id/revoke`, `POST /activation_codes`, `GET /license`. Device activation and token refresh are desktop-only and must not be performed by browser. Exact fields and MFA requirements need OpenAPI confirmation.

**Expected data:** Device ID/label, tenant/facility, assigned user, OS/version, status, current epoch, last-seen time and license/grace metadata when exposed.

**Validation:** Device label/code constraints, activation-code expiry and revocation requirements come from backend. Never display secret activation material beyond the documented one-time view.

**Errors:** Not found/forbidden, already revoked, stale state, MFA required, 409, 422, throttling and network failure. Show whether revocation was server-confirmed.

**Acceptance:** Data is tenant-scoped by backend; revocation clearly warns of impact and follows reauthentication/MFA policy; UI distinguishes pending request from confirmed revoked state.

**Current implementation status (2026-12-23):** In-memory synthetic UI preview implemented in `frontend/src/features/devices/` (listing, search, status/hospital filters, pagination, detail dialog with epoch/sync/license/last-seen presentation, local-preview revocation confirmation). Real device telemetry, license APIs, activation-code generation, and server-confirmed MFA revocation remain pending.
