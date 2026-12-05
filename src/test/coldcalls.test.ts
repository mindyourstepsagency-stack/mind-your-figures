import { describe, expect, it } from "vitest";
import { archiveCall, isActiveLead, restoreCall, calendarInvitation, CALENDAR_INSERT_PATH } from "@/lib/coldcalls";

describe("cold call archief", () => {
  it("een klantafspraak vraagt een Google e-mailuitnodiging aan voor de klant", () => {
    expect(calendarInvitation("klant@example.com").attendees).toEqual([{ email: "klant@example.com" }]);
    expect(new URL(CALENDAR_INSERT_PATH, "https://calendar.example").searchParams.get("sendUpdates")).toBe("all");
  });
  it("Geen gehoor bewaart de lead buiten de actieve bellijst", () => {
    const patch = archiveCall("Geen gehoor", "2026-12-05T18:05:00Z");
    expect(patch.archived_reason).toBe("Geen gehoor");
    expect(patch.archived_at).toBe("2026-12-05T18:05:00Z");
    expect(isActiveLead({ stage: "Outreach", ...patch })).toBe(false);
  });
  it("Geen interesse bewaart de lead voor toekomstig contact", () => {
    const patch = archiveCall("Geen interesse", "2026-12-05T18:05:00Z");
    expect(patch.archived_reason).toBe("Geen interesse");
    expect(isActiveLead({ stage: "Gesprek", ...patch })).toBe(false);
  });
  it("terugzetten maakt een gearchiveerde lead opnieuw belbaar", () => {
    const restored = { ...archiveCall("Geen interesse", "2026-12-05T18:05:00Z"), ...restoreCall("2026-12-06T10:00:00Z") };
    expect(restored.archived_reason).toBeNull();
    expect(restored.next_action).toBe("Opnieuw bellen");
    expect(isActiveLead(restored)).toBe(true);
  });
});