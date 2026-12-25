/**
 * Synthetic, non-PHI UI fixtures for isolated development and testing only.
 * Kept strictly separate from `src/api/`.
 * Disabled by default unless `VITE_ENABLE_SYNTHETIC_FIXTURES=true`.
 */

export interface SyntheticModuleMetric {
  id: string;
  label: string;
  placeholderValue: string;
  note: string;
}

export const SYNTHETIC_DASHBOARD_METRICS: readonly SyntheticModuleMetric[] = [
  {
    id: "syn-hospitals",
    label: "Tenants / Facilities (Synthetic)",
    placeholderValue: "—",
    note: "Awaiting approved aggregate contract",
  },
  {
    id: "syn-users",
    label: "Active Memberships (Synthetic)",
    placeholderValue: "—",
    note: "Awaiting approved membership contract",
  },
  {
    id: "syn-devices",
    label: "Registered Devices (Synthetic)",
    placeholderValue: "—",
    note: "Awaiting approved device status contract",
  },
  {
    id: "syn-sync",
    label: "Sync Health (Synthetic)",
    placeholderValue: "—",
    note: "Awaiting approved sync summary contract",
  },
];
