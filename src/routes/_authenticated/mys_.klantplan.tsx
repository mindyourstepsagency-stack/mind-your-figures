import { createFileRoute, Link } from "@tanstack/react-router";
import { useSuspenseQuery } from "@tanstack/react-query";
import { useState, type FormEvent } from "react";
import { toast } from "sonner";
import { Copy, Phone, Plus, Save } from "lucide-react";
import { leadsQuery, useInsert, useUpdate, useLiveSync, type Lead } from "@/lib/data";
import { CHANNELS, PAINS, buildPlan, type Pain } from "@/lib/klantplan";
import { createLeadPlan, readLeadPlan } from "@/lib/lead-plan";
import { SERVICES, SOURCES, STAGES } from "@/lib/finance";
import { PageHead, fieldCls } from "@/components/cockpit/ui";
import { Button } from "@/components/ui/button";

export const Route = createFileRoute("/_authenticated/mys_/klantplan")({
  validateSearch: (s: Record<string, unknown>): { lead?: string } => typeof s["lead"] === "string" && s["lead"] ? { lead: s["lead"] } : {},
  head: () => ({ meta: [
    { title: "Leads & klantplan — MindYourSteps" }, { name: "description", content: "Leg een lead vast met een passend klantplan en bewaar het volledige voorstel." },
    { property: "og:title", content: "Leads & klantplan — MindYourSteps" }, { property: "og:description", content: "Leadgegevens en een passend klantplan samen bewaren." },
    { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary" },
  ] }),
  loader: ({ context }) => context.queryClient.ensureQueryData(leadsQuery),
  component: Klantplan,
});

function Klantplan() {
  useLiveSync(["leads"]);
  const { data: leads } = useSuspenseQuery(leadsQuery);
  const { lead: leadId } = Route.useSearch();
  const navigate = Route.useNavigate();
  const lead = leads.find((l) => l.id === leadId);
  return <>
    <PageHead kicker="MindYourSteps" title="Leads & klantplan" sub="" />
    <div className="mb-5 flex flex-wrap items-end gap-3">
      <label className="min-w-0 flex-1 text-xs text-muted-foreground">Opgeslagen lead
        <select aria-label="Opgeslagen lead" className={`${fieldCls} mt-1`} value={leadId ?? ""} onChange={(e) => void navigate({ search: e.target.value ? { lead: e.target.value } : {} })}>
          <option value="">Nieuwe lead</option>
          {leads.filter((l) => !l.archived_reason).map((l) => <option key={l.id} value={l.id}>{l.business}</option>)}
        </select>
      </label>
      <Button variant="outline" onClick={() => void navigate({ search: {} })}><Plus /> Nieuwe lead</Button>
    </div>
    {leadId && !lead ? <p className="text-sm text-muted-foreground">Deze lead is niet gevonden.</p> : <PlanEditor key={lead?.id ?? "new"} lead={lead} />}
  </>;
}

function PlanEditor({ lead }: { lead: Lead | undefined }) {
  const saved = readLeadPlan(lead?.client_plan);
  const [f, setF] = useState({
    business: lead?.business ?? "", contact: lead?.contact ?? "", email: lead?.email ?? "", phone: lead?.phone ?? "",
    sector: saved?.input.sector ?? lead?.sector ?? "", source: lead?.source ?? "Instagram", stage: lead?.stage ?? "Prospect",
    service: lead?.service ?? "Website", problem: lead?.problem ?? "", value: String(lead?.value ?? ""), notes: lead?.notes ?? "",
  });
  const [web, setWeb] = useState(saved?.input.hasWebsite ?? false);
  const [pains, setPains] = useState<Pain[]>(saved?.input.pains ?? ["lead"]);
  const [channels, setChannels] = useState<string[]>(saved?.input.channels ?? ["SMS", "E-mail"]);
  const ai = saved?.input.ai ?? "Anthropic";
  const input = { name: f.business, sector: f.sector, hasWebsite: web, pains, channels, ai };
  const plan = buildPlan(input);
  const insert = useInsert("leads");
  const update = useUpdate("leads");
  const navigate = Route.useNavigate();
  const pending = insert.isPending || update.isPending;
  const set = (key: keyof typeof f) => (e: { target: { value: string } }) => setF((prev) => ({ ...prev, [key]: e.target.value }));
  const toggle = <T,>(values: T[], value: T) => values.includes(value) ? values.filter((v) => v !== value) : [...values, value];
  function submit(e: FormEvent) {
    e.preventDefault();
    if (pending || !f.business.trim()) return;
    const snapshot = createLeadPlan({ ...input, name: f.business.trim() });
    const patch = { ...f, business: f.business.trim(), value: Number(f.value) || 0, client_plan: snapshot, updated_at: new Date().toISOString() };
    if (lead) {
      update.mutate({ id: lead.id, patch }, { onSuccess: () => toast.success("Lead en volledig klantplan bijgewerkt.") });
    } else {
      const id = crypto.randomUUID();
      insert.mutate({ ...patch, id, next_action: "Cold call" }, { onSuccess: () => {
        toast.success("Lead en volledig klantplan opgeslagen.");
        void navigate({ search: { lead: id }, replace: true });
      } });
    }
  }
  return <form onSubmit={submit}>
    <fieldset disabled={pending} className="min-w-0">
      <div className="grid gap-6 lg:grid-cols-[minmax(0,22rem)_minmax(0,1fr)]">
        <section className="min-w-0 space-y-5">
          <h2 className="font-semibold">{lead ? "Leadgegevens" : "Nieuwe lead"}</h2>
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-1">
            <label className="text-xs text-muted-foreground">Bedrijf *<input required className={fieldCls} value={f.business} onChange={set("business")} /></label>
            <label className="text-xs text-muted-foreground">Contactpersoon<input className={fieldCls} value={f.contact} onChange={set("contact")} /></label>
            <label className="text-xs text-muted-foreground">E-mail<input type="email" className={fieldCls} value={f.email} onChange={set("email")} /></label>
            <label className="text-xs text-muted-foreground">Telefoon<input type="tel" className={fieldCls} value={f.phone} onChange={set("phone")} /></label>
            <label className="text-xs text-muted-foreground">Sector<input className={fieldCls} value={f.sector} onChange={set("sector")} /></label>
            <label className="text-xs text-muted-foreground">Waarde (€)<input type="number" min="0" step="0.01" className={fieldCls} value={f.value} onChange={set("value")} /></label>
            <label className="text-xs text-muted-foreground">Bron<select className={fieldCls} value={f.source} onChange={set("source")}>{SOURCES.map((s) => <option key={s}>{s}</option>)}</select></label>
            <label className="text-xs text-muted-foreground">Stage<select className={fieldCls} value={f.stage} onChange={set("stage")}>{STAGES.map((s) => <option key={s}>{s}</option>)}</select></label>
            <label className="text-xs text-muted-foreground">Dienst<select className={fieldCls} value={f.service} onChange={set("service")}>{SERVICES.map((s) => <option key={s}>{s}</option>)}</select></label>
            <label className="text-xs text-muted-foreground">Probleem<input className={fieldCls} value={f.problem} onChange={set("problem")} /></label>
            <label className="text-xs text-muted-foreground">Notities<textarea aria-label="Notities" className={`${fieldCls} h-24 py-2`} value={f.notes} onChange={set("notes")} /></label>
          </div>
          <div className="space-y-4 border-t border-border pt-5">
            <h2 className="font-semibold">Klant­situatie</h2>
            <div className="text-xs text-muted-foreground">Heeft een website?
              <div className="mt-2 flex gap-2" role="group" aria-label="Heeft een website">
                <Button type="button" size="sm" variant={web ? "default" : "outline"} aria-pressed={web} onClick={() => setWeb(true)}>Ja</Button>
                <Button type="button" size="sm" variant={!web ? "default" : "outline"} aria-pressed={!web} onClick={() => setWeb(false)}>Nee</Button>
              </div>
            </div>
            <div className="text-xs text-muted-foreground">Pijnpunten<div className="mt-2 space-y-2">{PAINS.map(([key, label]) => <label key={key} className="flex items-start gap-2 text-sm text-foreground"><input type="checkbox" className="mt-1 shrink-0" checked={pains.includes(key)} onChange={() => setPains(toggle(pains, key))} />{label}</label>)}</div></div>
            <div className="text-xs text-muted-foreground">Kanalen<div className="mt-2 flex flex-wrap gap-3">{CHANNELS.map((c) => <label key={c} className="flex items-center gap-2 text-sm text-foreground"><input type="checkbox" checked={channels.includes(c)} onChange={() => setChannels(toggle(channels, c))} />{c}</label>)}</div></div>
          </div>
        </section>
        <section className="min-w-0 border-t border-border pt-5 lg:border-t-0 lg:border-l lg:pt-0 lg:pl-6">
          <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
            <h2 className="min-w-0 break-words text-lg font-semibold">Klantplan{f.business ? ` · ${f.business}` : ""}</h2>
            <Button type="button" variant="secondary" size="sm" onClick={async () => { try { await navigator.clipboard.writeText(plan.text); toast.success("Plan gekopieerd"); } catch { toast.error("Kopiëren is niet gelukt."); } }}><Copy /> Kopieer</Button>
          </div>
          <ul className="space-y-5">{plan.steps.map((s) => <li key={s.d}>
            <h3 className="font-semibold text-primary">{s.d} <span className="font-normal text-muted-foreground">— {s.t}</span></h3>
            <ul className="mt-2 list-disc space-y-1 pl-5 text-sm leading-relaxed text-muted-foreground">{s.k.map((k) => <li key={k}>{k}</li>)}</ul>
          </li>)}</ul>
          <div className="mt-6 grid gap-6 border-t border-border pt-5 xl:grid-cols-2">
            <div><h3 className="mb-3 font-semibold">Workflows</h3>{plan.workflows.length === 0 ? <p className="text-sm text-muted-foreground">Geen.</p> : <ul className="space-y-3 text-sm">{plan.workflows.map((w) => <li key={w[0]}><div className="font-medium">{w[0]}</div><div className="break-all font-mono text-xs text-alg">/webhook/{w[1]}</div><div className="text-muted-foreground">{w[2]}</div></li>)}</ul>}</div>
            <div><h3 className="mb-3 font-semibold">Vragen voor de diagnose</h3><ul className="list-disc space-y-2 pl-5 text-sm text-muted-foreground">{plan.questions.map((q) => <li key={q}>{q}</li>)}</ul></div>
          </div>
        </section>
      </div>
      <div className="mt-6 flex flex-wrap gap-3 border-t border-border pt-5">
        <Button type="submit" disabled={pending}><Save />{pending ? "Opslaan…" : lead ? "Lead en klantplan bijwerken" : "Lead en klantplan opslaan"}</Button>
        {lead && !lead.archived_reason && <Button type="button" variant="outline" asChild><Link to="/mys/coldcalls" search={{ lead: lead.id }}><Phone /> Cold calls</Link></Button>}
      </div>
    </fieldset>
  </form>;
}
