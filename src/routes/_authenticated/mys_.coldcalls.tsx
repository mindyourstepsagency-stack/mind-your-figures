import { createFileRoute, Link } from "@tanstack/react-router";
import { useSuspenseQuery } from "@tanstack/react-query";
import { toast } from "sonner";
import { useState } from "react";
import { Archive, Phone } from "lucide-react";
import content from "@/lib/mys-content.json";
import { leadsQuery, useUpdate, useLiveSync } from "@/lib/data";
import { archiveCall, isActiveLead, type ArchiveReason } from "@/lib/coldcalls";
import { CallBooking } from "@/components/cockpit/call-booking";
import { CallArchive } from "@/components/cockpit/call-archive";
import { readLeadPlan } from "@/lib/lead-plan";
import { fillScript } from "@/lib/klantplan";
import { PageHead, Panel, fieldCls } from "@/components/cockpit/ui";
import { Button } from "@/components/ui/button";

export const Route = createFileRoute("/_authenticated/mys_/coldcalls")({
  validateSearch: (s: Record<string, unknown>): { script?: string; lead?: string } => ({
    ...(typeof s["script"] === "string" ? { script: s["script"] } : {}),
    ...(typeof s["lead"] === "string" && s["lead"] ? { lead: s["lead"] } : {}),
  }),
  head: () => ({ meta: [
    { title: "Cold calls — MindYourSteps" }, { name: "description", content: "Belscripts per situatie, ingevuld met je lead." },
    { property: "og:title", content: "Cold calls — MindYourSteps" }, { property: "og:description", content: "Belscripts per situatie." },
    { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary" },
  ] }),
  loader: ({ context }) => context.queryClient.ensureQueryData(leadsQuery),
  component: ColdCalls,
});

const RESULTS: { r: string; patch: { stage?: string; next_action?: string } }[] = [
  { r: "Terugbellen", patch: { next_action: "Terugbellen" } },
  { r: "Interesse", patch: { stage: "Gesprek", next_action: "Diagnosegesprek plannen" } },
];

function ColdCalls() {
  useLiveSync(["leads"]);
  const [view, setView] = useState<"calls" | "archive">("calls");
  const { data: leads } = useSuspenseQuery(leadsQuery);
  const { script: sid = "automations", lead: leadId } = Route.useSearch();
  const navigate = Route.useNavigate();
  const update = useUpdate("leads");
  const script = content.scripts.find((s) => s.id === sid) ?? content.scripts[0];
  const lead = leads.find((l) => l.id === leadId && isActiveLead(l));
  const go = (p: { script?: string; lead?: string }) => void navigate({ search: (prev) => {
    const n = { ...prev, ...p }; return { ...(n.script ? { script: n.script } : {}), ...(n.lead ? { lead: n.lead } : {}) }; }, replace: true });
  if (!script) return null;
  const text = fillScript(script.body, { bedrijf: lead?.business, contact: lead?.contact, sector: lead?.sector, pijnpunt: lead?.problem, naam: "Danny", merk: "MindYourSteps" });
  const clientPlan = readLeadPlan(lead?.client_plan);
  const sections = text.split(/\n\n+/);
  const open = leads.filter(isActiveLead);
  const archived = leads.filter((l) => l.archived_reason);
  function archive(reason: ArchiveReason) {
    if (!lead) return;
    update.mutate({ id: lead.id, patch: archiveCall(reason, new Date().toISOString()) }, { onSuccess: () => { toast.success(`${lead.business} bewaard in het belarchief.`); go({ lead: "" }); } });
  }
  return (
    <>
      <PageHead kicker="MindYourSteps" title="Cold calls" sub="Kies een script, kies je lead en volg de gesprekstekst." />
      <div className="mb-4 flex flex-wrap gap-2" role="group" aria-label="Cold call weergave">
        <Button variant={view === "calls" ? "default" : "outline"} aria-pressed={view === "calls"} onClick={() => setView("calls")}><Phone className="size-4" /> Bellijst ({open.length})</Button>
        <Button variant={view === "archive" ? "default" : "outline"} aria-pressed={view === "archive"} onClick={() => setView("archive")}><Archive className="size-4" /> Belarchief ({archived.length})</Button>
      </div>
      {view === "archive" ? <CallArchive leads={leads} onRestore={(id) => { go({ lead: id }); setView("calls"); }} /> : <>
      <div className="grid gap-3 md:grid-cols-3">
        {content.scripts.map((s) => (
          <Button variant="outline" key={s.id} onClick={() => go({ script: s.id })} className={`h-auto flex-col items-start whitespace-normal p-4 text-left transition-colors ${s.id === script.id ? "border-ring" : "hover:border-ring/50"}`}>
            <div className="font-semibold">{s.name}</div>
            <div className="mt-1 text-xs text-muted-foreground">{s.desc}</div>
            <div className="mt-2 font-mono text-[10px] text-muted-foreground">{s.body.split(/\n\n+/).length} stappen</div>
          </Button>))}
      </div>
      <div className="mt-4 grid gap-4 lg:grid-cols-[20rem_minmax(0,1fr)]">
        <Panel title="Lead">
          <select aria-label="Kies lead" className={fieldCls} value={leadId ?? ""} onChange={(e) => go({ lead: e.target.value })}>
            <option value="">— kies een lead —</option>{open.map((l) => <option key={l.id} value={l.id}>{l.business}</option>)}</select>
          {lead && <div className="mt-3 space-y-1 text-sm"><div className="font-medium">{lead.business}</div>
            <div className="text-muted-foreground">{[lead.contact, lead.sector, lead.stage].filter(Boolean).join(" · ")}</div>
            {lead.problem && <div className="text-xs text-muted-foreground">Pijnpunt: {lead.problem}</div>}</div>}
          <div className="mt-4 grid grid-cols-2 gap-2">{RESULTS.map((x) => (
            <Button key={x.r} size="sm" variant="secondary" disabled={!lead || update.isPending} onClick={() => lead && update.mutate({ id: lead.id, patch: { ...x.patch, updated_at: new Date().toISOString() } }, { onSuccess: () => toast.success(`${lead.business}: ${x.r}`) })}>{x.r}</Button>))}
            {(["Geen gehoor", "Geen interesse"] as const).map((reason) => <Button key={reason} size="sm" variant="outline" disabled={!lead || update.isPending} onClick={() => archive(reason)}>{reason}</Button>)}
          </div>
          {lead && <div className="mt-4 border-t border-border pt-4">
            <Button variant="outline" size="sm" asChild><Link to="/mys/klantplan" search={{ lead: lead.id }}>Klantplan bekijken</Link></Button>
            {clientPlan && <details className="mt-3 text-sm"><summary className="cursor-pointer text-primary">Bewaard klantplan</summary><p className="mt-2 whitespace-pre-line break-words text-muted-foreground">{clientPlan.plan.text}</p></details>}
          </div>}
          {lead && <CallBooking key={lead.id} lead={lead} />}
        </Panel>
        <Panel title={script.name}>
          <ol className="space-y-4">{sections.map((sec, i) => { const [head, ...rest] = sec.split("\n"); return (
            <li key={i}><div className="font-mono text-xs uppercase tracking-wider text-primary">{head}</div>
              <p className="mt-1 whitespace-pre-line text-sm leading-relaxed">{rest.join("\n")}</p></li>); })}</ol>
        </Panel>
      </div>
      </>}
    </>
  );
}
