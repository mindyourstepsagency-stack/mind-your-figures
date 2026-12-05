import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { calendarInvitation, CALENDAR_INSERT_PATH } from "./coldcalls";

export const bookCallAppointment = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator(z.object({ leadId: z.uuid(), email: z.email(), phone: z.string().max(40), start: z.iso.datetime(), duration: z.number().int().min(5).max(480) }))
  .handler(async ({ data, context }) => {
    const { calendarRequest } = await import("./calendar.server");
    const calendar = await calendarRequest<{ id: string; timeZone: string }>("/calendars/primary?fields=id,timeZone");
    if (!calendar) throw new Error("Google Agenda is niet beschikbaar.");
    if (typeof context.claims.email !== "string" || calendar.id.toLowerCase() !== context.claims.email.toLowerCase()) {
      throw new Error("Alleen de eigenaar van de gekoppelde Google Agenda kan hier afspraken plannen.");
    }
    const { data: lead, error } = await context.supabase.from("leads").select("*").eq("id", data.leadId).eq("user_id", context.userId).single();
    if (error || !lead || lead.archived_reason) throw new Error("Selecteer een actieve klant uit je eigen bellijst.");
    if (lead.appointment_event_id && lead.appointment_start && new Date(lead.appointment_start).getTime() > Date.now()) {
      throw new Error("Deze klant heeft al een komende afspraak. Wijzig die in Google Agenda.");
    }
    const start = new Date(data.start);
    if (start.getTime() <= Date.now()) throw new Error("Kies een tijdstip in de toekomst.");
    const end = new Date(start.getTime() + data.duration * 60_000).toISOString();
    // Stable provider ID prevents a retry from creating a second invitation.
    const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(`${context.userId}:${lead.id}:${data.start}`));
    const id = Array.from(new Uint8Array(digest), (b) => b.toString(16).padStart(2, "0")).join("");
    const existing = await calendarRequest<{ id: string; htmlLink: string; status?: string; attendees?: { email: string }[] }>(`/calendars/primary/events/${id}`, undefined, true);
    if (existing && (existing.status === "cancelled" || !existing.attendees?.some((a) => a.email.toLowerCase() === data.email.toLowerCase()))) {
      throw new Error("Er bestaat al een andere afspraak voor dit tijdstip. Controleer Google Agenda.");
    }
    let event = existing;
    if (!event) {
      const availability = await calendarRequest<{ calendars: Record<string, { busy: unknown[]; errors?: unknown[] }> }>("/freeBusy", {
        method: "POST", body: JSON.stringify({ timeMin: data.start, timeMax: end, items: [{ id: calendar.id }] }),
      });
      const slot = availability?.calendars[calendar.id];
      if (!slot || slot.errors?.length) throw new Error("Beschikbaarheid kon niet worden gecontroleerd. Probeer opnieuw.");
      if (slot.busy.length) throw new Error("Je agenda is bezet op dit tijdstip. Kies een ander moment.");
      event = await calendarRequest<{ id: string; htmlLink: string }>(CALENDAR_INSERT_PATH, {
        method: "POST", body: JSON.stringify({ id, summary: `MindYourSteps — ${lead.business}`, description: `Diagnosegesprek met ${lead.contact || lead.business}.`, start: { dateTime: data.start, timeZone: calendar.timeZone }, end: { dateTime: end, timeZone: calendar.timeZone }, ...calendarInvitation(data.email) }),
      });
    }
    if (!event) throw new Error("Google heeft geen afspraak teruggegeven.");
    const { error: saveError } = await context.supabase.from("leads").update({ email: data.email, phone: data.phone || null, appointment_event_id: event.id, appointment_start: data.start, appointment_end: end, stage: "Gesprek", next_action: "Diagnosegesprek", next_action_date: new Intl.DateTimeFormat("en-CA", { timeZone: calendar.timeZone, year: "numeric", month: "2-digit", day: "2-digit" }).format(start), updated_at: new Date().toISOString() }).eq("id", lead.id).eq("user_id", context.userId);
    return { url: event.htmlLink, saved: !saveError };
  });