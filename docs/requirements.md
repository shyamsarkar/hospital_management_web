# Web portal requirements

## Scope and actors

The portal administers organizations and control-plane resources. It excludes clinical patient, appointment, consultation, billing, IPD, pharmacy and lab workflows. Roles below are product-level actor descriptions; exact permission codes and grants must come from Rails `/auth/me` and the reviewed API contract.

| Actor | Intended access |
|---|---|
| Tenant/hospital administrator | Authorized organization, membership, role, device, license, sync, audit and settings data for own tenant |
| Tenant staff administrator | Limited user/device/report functions according to backend permissions |
| Platform super administrator | Platform tenant/plan/subscription/invoice functions, with elevated authentication and audit requirements |
| Read-only auditor | Read-only audit/report views if a backend permission is defined |

## Module index

Detailed purpose, allowed roles, screens, API dependencies, data, validation, errors and acceptance criteria are maintained in each module document:

- [Authentication](modules/authentication.md)
- [Dashboard](modules/dashboard.md)
- [Hospitals](modules/hospitals.md)
- [Users](modules/users.md)
- [Roles and permissions](modules/roles-permissions.md)
- [Devices](modules/devices.md)
- [Synchronization](modules/synchronization.md)
- [Reports and audit logs](modules/reports.md)
- [Settings](modules/settings.md)

## Cross-module requirements

- Show backend-backed data only. Empty, loading, stale, failed and forbidden states are distinct.
- Use server pagination/filtering/sorting where offered; never imply a partial page is the complete dataset.
- Provide confirmation for destructive or access-revoking actions; require MFA where the backend contract requires it.
- Do not disclose whether an inaccessible cross-tenant resource exists; follow backend 403/404 behavior.
- Support keyboard access, responsive layouts, light/dark/system theme and accessible status feedback.
- Keep PHI and session credentials out of browser storage, URLs, logs and telemetry.
- Display timestamps with an agreed timezone policy and retain the API timestamp value for correct conversion. Timezone display policy remains to be confirmed.
