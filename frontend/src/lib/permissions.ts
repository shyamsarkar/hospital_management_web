/**
 * UI-only permission helpers.
 *
 * IMPORTANT:
 * - Exact permission codes are NOT yet defined by a verified Rails OpenAPI spec.
 * - Do NOT invent domain permission codes (and never clinical codes).
 * - Hiding or disabling UI elements is UX only; Rails independently enforces
 *   all authorization and tenant boundaries.
 */

export type PermissionSet = ReadonlySet<string>;

export function createEmptyPermissionSet(): PermissionSet {
  return new Set<string>();
}

export function hasPermission(permissions: PermissionSet, requiredCode: string): boolean {
  return permissions.has(requiredCode);
}

export function hasAllPermissions(
  permissions: PermissionSet,
  requiredCodes: readonly string[],
): boolean {
  return requiredCodes.every((code) => permissions.has(code));
}
