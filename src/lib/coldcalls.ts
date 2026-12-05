export const BOOKING_URL = "https://calendar.app.google/bWfDp6Bnqfe5vawJ8";
export const ARCHIVE_REASONS = ["Geen gehoor", "Geen interesse"] as const;
export type ArchiveReason = (typeof ARCHIVE_REASONS)[number];

export function archiveCall(reason: ArchiveReason, now: string) {
  return { archived_reason: reason, archived_at: now, next_action: "Later opnieuw contacteren", updated_at: now };
}

export function restoreCall(now: string) {
  return { archived_reason: null, archived_at: null, stage: "Outreach", next_action: "Opnieuw bellen", updated_at: now };
}

export function isActiveLead(lead: { stage: string; archived_reason?: string | null }) {
  return !lead.archived_reason && lead.stage !== "Klant" && lead.stage !== "Verloren";
}

export function calendarInvitation(email: string) {
  return { attendees: [{ email }], guestsCanModify: false };
}
export const CALENDAR_INSERT_PATH = "/calendars/primary/events?sendUpdates=all";