import { useState, type FormEvent } from "react";
import { useServerFn } from "@tanstack/react-start";
import { useQueryClient } from "@tanstack/react-query";
import { CalendarPlus, ExternalLink, Mail } from "lucide-react";
import { toast } from "sonner";
import { bookCallAppointment } from "@/lib/appointments.functions";
import { BOOKING_URL } from "@/lib/coldcalls";
import type { Lead } from "@/lib/data";
import { Button } from "@/components/ui/button";
import { fieldCls } from "./ui";

export function CallBooking({ lead }: { lead: Lead }) {
  const book = useServerFn(bookCallAppointment);
  const qc = useQueryClient();
  const [email, setEmail] = useState(lead.email ?? "");
  const [phone, setPhone] = useState(lead.phone ?? "");
  const [start, setStart] = useState("");
  const [duration, setDuration] = useState(30);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState("");
  const [url, setUrl] = useState("");
  const upcoming = lead.appointment_start && new Date(lead.appointment_start).getTime() > Date.now();
  async function submit(e: FormEvent) {
    e.preventDefault();
    setPending(true); setError("");
    try {
      const result = await book({ data: { leadId: lead.id, email: email.trim(), phone: phone.trim(), start: new Date(start).toISOString(), duration } });
      setUrl(result.url);
      if (result.saved) {
        await qc.invalidateQueries({ queryKey: ["leads"] });
        toast.success("Afspraak in Google Agenda; e-mailuitnodiging aangevraagd.");
      } else {
        setError("Afspraak staat in Google Agenda, maar de klantgegevens zijn niet opgeslagen. Probeer met dezelfde gegevens opnieuw.");
      }
    } catch (err) { setError(err instanceof Error ? err.message : "Plannen is niet gelukt. Probeer opnieuw."); }
    finally { setPending(false); }
  }
  return <section className="mt-5 border-t border-border pt-4">
    <h3 className="flex items-center gap-2 text-sm font-semibold"><CalendarPlus className="size-4 text-primary" /> Afspraak plannen</h3>
    {upcoming ? <div className="mt-3 space-y-2 text-sm">
      <p>{new Date(lead.appointment_start ?? "").toLocaleString("nl-BE")}</p>
      <p className="break-all text-muted-foreground">{lead.email}</p>
      <Button variant="outline" size="sm" asChild><a href={`https://calendar.google.com/calendar/u/0/r`} target="_blank" rel="noopener noreferrer"><ExternalLink className="size-3.5" /> Google Agenda</a></Button>
    </div> : <form onSubmit={submit} className="mt-3 space-y-3">
      <label className="block text-xs text-muted-foreground">E-mailadres klant *<input required type="email" className={fieldCls} value={email} onChange={(e) => setEmail(e.target.value)} /></label>
      <label className="block text-xs text-muted-foreground">Telefoonnummer<input type="tel" maxLength={40} className={fieldCls} value={phone} onChange={(e) => setPhone(e.target.value)} /></label>
      <label className="block text-xs text-muted-foreground">Datum en tijd *<input required type="datetime-local" className={`${fieldCls} min-w-0`} value={start} onChange={(e) => setStart(e.target.value)} /></label>
      <label className="block text-xs text-muted-foreground">Duur (minuten)<input required type="number" min={5} max={480} className={fieldCls} value={duration} onChange={(e) => setDuration(Number(e.target.value))} /></label>
      <p className="text-xs text-muted-foreground">Tijdzone: {Intl.DateTimeFormat().resolvedOptions().timeZone}. Bevestiging per e-mail via Google Agenda.</p>
      <Button type="submit" disabled={pending} className="w-full"><Mail className="size-4" />{pending ? "Bezig met plannen…" : "Plannen + e-mailuitnodiging"}</Button>
    </form>}
    {error && <p role="alert" className="mt-3 break-words text-sm text-loss">{error}</p>}
    {url && <a className="mt-2 block text-sm text-primary underline" href={url} target="_blank" rel="noopener noreferrer">Bekijk geplande afspraak</a>}
    <Button asChild variant="ghost" size="sm" className="mt-3"><a href={BOOKING_URL} target="_blank" rel="noopener noreferrer"><ExternalLink className="size-3.5" /> Boekingspagina</a></Button>
  </section>;
}