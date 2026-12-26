import type { QueryClient } from "@tanstack/react-query";

/**
 * Centralized TanStack Query key factories.
 *
 * Tenant-isolation invariant:
 * Every hospital-scoped query key MUST start with `HOSPITAL_SCOPED_ROOT_KEY`
 * followed by the active `hospitalId` (or `"__global__"` for Super Admin
 * global scope). Switching hospitals cancels and removes all cached entries
 * under `HOSPITAL_SCOPED_ROOT_KEY` so data from a previous hospital can never
 * appear in a newly selected context.
 */

export const HOSPITAL_SCOPED_ROOT_KEY = "hospital" as const;
export const GLOBAL_SCOPE_KEY = "__global__" as const;

export const authKeys = {
  all: ["auth"] as const,
  me: () => ["auth", "me"] as const,
  hospitals: () => ["auth", "hospitals"] as const,
};

export function createHospitalScopedKey<T extends readonly unknown[]>(
  hospitalId: string | null,
  scope: string,
  ...params: T
) {
  return [HOSPITAL_SCOPED_ROOT_KEY, hospitalId ?? GLOBAL_SCOPE_KEY, scope, ...params] as const;
}

export async function cancelHospitalScopedQueries(queryClient: QueryClient): Promise<void> {
  await queryClient.cancelQueries({ queryKey: [HOSPITAL_SCOPED_ROOT_KEY] });
}

export function clearHospitalScopedQueries(queryClient: QueryClient): void {
  queryClient.removeQueries({ queryKey: [HOSPITAL_SCOPED_ROOT_KEY] });
}

export async function resetAuthAndHospitalCache(queryClient: QueryClient): Promise<void> {
  await queryClient.cancelQueries({ queryKey: [HOSPITAL_SCOPED_ROOT_KEY] });
  await queryClient.cancelQueries({ queryKey: authKeys.all });
  queryClient.removeQueries({ queryKey: [HOSPITAL_SCOPED_ROOT_KEY] });
  queryClient.removeQueries({ queryKey: authKeys.hospitals() });
  queryClient.removeQueries({ queryKey: authKeys.me() });
}
