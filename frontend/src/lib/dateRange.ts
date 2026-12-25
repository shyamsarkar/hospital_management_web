/**
 * UTC calendar-day comparisons for synthetic preview filters.
 * Timezone display policy is still pending owner approval, so filters use the
 * date prefix of stored ISO timestamps and never invent a tenant timezone.
 */

const ISO_DAY = /^(\d{4}-\d{2}-\d{2})/;

export function isoCalendarDay(iso: string): string | null {
  const match = ISO_DAY.exec(iso);
  return match?.[1] ?? null;
}

export function isDateRangeInvalid(from: string, to: string): boolean {
  return Boolean(from && to && from > to);
}

/**
 * When both bounds are empty, every timestamp matches, including null.
 * A null timestamp does not match once either bound is set.
 */
export function isIsoInDateRange(iso: string | null, from: string, to: string): boolean {
  if (!from && !to) {
    return true;
  }
  if (!iso) {
    return false;
  }
  const day = isoCalendarDay(iso);
  if (!day) {
    return false;
  }
  if (from && day < from) {
    return false;
  }
  if (to && day > to) {
    return false;
  }
  return true;
}
