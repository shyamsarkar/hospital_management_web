/**
 * API contract types aligned with `backend/docs/openapi.yaml` and
 * `backend/app/services/authorization/permissions.rb`.
 *
 * Provisional error/pagination envelopes remain until full OpenAPI codegen
 * (`openapi-typescript`) is enabled across all future control-plane modules.
 */

export interface ProvisionalApiErrorBody {
  code?: string;
  message?: string;
  details?: Record<string, string[] | string>;
  request_id?: string;
}

export interface ProvisionalApiErrorEnvelope {
  error?: ProvisionalApiErrorBody;
}

export interface ProvisionalPaginationMeta {
  page: number;
  per_page: number;
  total?: number;
}

export type GlobalRole = "none" | "super_admin";
export type HospitalStatus = "active" | "inactive";
export type MembershipStatus = "active" | "inactive";

export interface AuthUserSummary {
  id: string;
  email: string;
  global_role: GlobalRole;
}

export interface HospitalSummary {
  id: string;
  name: string;
  status: HospitalStatus;
}

export interface RoleSummary {
  id: string;
  code: string;
  name: string;
}

export interface MembershipSummary {
  hospital: HospitalSummary;
  role: RoleSummary;
  status: MembershipStatus;
  permissions: string[];
}

export interface CurrentIdentity {
  user: AuthUserSummary;
  hospital: HospitalSummary | null;
  memberships: MembershipSummary[];
  /** Permissions scoped strictly to the currently selected hospital (`[]` when none selected). */
  permissions: string[];
  /** Global Super Admin permissions; never merged into hospital-scoped `permissions`. */
  global_permissions: string[];
}

export interface HospitalDirectoryItem {
  id: string;
  name: string;
  status: HospitalStatus;
  selectable: boolean;
  membership_status?: "active";
  role?: RoleSummary;
}

export interface HospitalListResponse {
  hospitals: HospitalDirectoryItem[];
}

export interface CsrfResponse {
  csrf_token: string;
}

export interface LoginRequest {
  email: string;
  password: string;
  client_type: "web";
  hospital_id?: string;
}

export interface SwitchHospitalRequest {
  hospital_id: string | null;
}

export interface LogoutResponse {
  ok: boolean;
}
