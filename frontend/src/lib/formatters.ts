/**
 * Shared formatting helpers.
 *
 * Security / product rules (AGENTS.md):
 * - SaaS money arrives as integer paise; format using integer arithmetic only
 *   (no floating-point division or rounding).
 * - Preserve original ISO timestamps; timezone display policy is still pending
 *   owner approval, so callers may pass an explicit IANA timezone.
 */

export function formatPaiseToInr(amountPaise: number): string {
  if (!Number.isSafeInteger(amountPaise)) {
    throw new Error("Money value must be a safe integer representing paise.");
  }

  const isNegative = amountPaise < 0;
  const absolutePaise = Math.abs(amountPaise);
  const rupees = Math.floor(absolutePaise / 100);
  const paise = absolutePaise % 100;

  // Format integer rupees using Indian grouping without floating-point math.
  const formattedRupees = new Intl.NumberFormat("en-IN", {
    maximumFractionDigits: 0,
  }).format(rupees);
  const formattedPaise = String(paise).padStart(2, "0");

  return `${isNegative ? "-" : ""}₹${formattedRupees}.${formattedPaise}`;
}

export function formatTimestamp(isoString: string, timeZone?: string): string {
  const parsed = new Date(isoString);
  if (Number.isNaN(parsed.getTime())) {
    return "Invalid timestamp";
  }

  return new Intl.DateTimeFormat("en-IN", {
    dateStyle: "medium",
    timeStyle: "short",
    ...(timeZone ? { timeZone } : {}),
  }).format(parsed);
}
