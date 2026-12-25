import type { AuditEventRecord, AuditEventResult } from "@/api/contracts";
import { isDateRangeInvalid, isIsoInDateRange } from "@/lib/dateRange";

export type AuditSourceFilter = "all_listed" | "rails_control_plane" | "desktop_unavailable";

export interface AuditEventFilter {
  search: string;
  eventType: string;
  hospitalId: string;
  result: "all" | AuditEventResult;
  source: AuditSourceFilter;
  from: string;
  to: string;
}

export function filterAuditEvents(
  events: readonly AuditEventRecord[],
  criteria: AuditEventFilter,
): AuditEventRecord[] {
  if (criteria.source === "desktop_unavailable" || isDateRangeInvalid(criteria.from, criteria.to)) {
    return [];
  }

  const query = criteria.search.trim().toLowerCase();
  return events
    .filter((event) => {
      if (criteria.source === "rails_control_plane" && event.source !== "rails_control_plane") {
        return false;
      }
      if (criteria.eventType !== "all" && event.eventType !== criteria.eventType) {
        return false;
      }
      if (criteria.hospitalId !== "all" && event.hospitalId !== criteria.hospitalId) {
        return false;
      }
      if (criteria.result !== "all" && event.result !== criteria.result) {
        return false;
      }
      if (!isIsoInDateRange(event.occurredAt, criteria.from, criteria.to)) {
        return false;
      }
      if (!query) {
        return true;
      }
      return (
        event.actorLabel.toLowerCase().includes(query) ||
        event.eventType.toLowerCase().includes(query) ||
        event.hospitalName.toLowerCase().includes(query) ||
        event.summary.toLowerCase().includes(query) ||
        event.requestReference.toLowerCase().includes(query)
      );
    })
    .slice()
    .sort((left, right) => right.occurredAt.localeCompare(left.occurredAt));
}
