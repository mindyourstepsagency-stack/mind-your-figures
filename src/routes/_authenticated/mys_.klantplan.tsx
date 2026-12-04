import { createFileRoute } from "@tanstack/react-router";
import { useSuspenseQuery } from "@tanstack/react-query";
import { useState } from "react";
import { toast } from "sonner";
import { leadsQuery, useUpdate } from "@/lib/data";
import { CHANNELS, PAINS, buildPlan, type Pain } from "@/lib/klantplan";
import { PageHead, Panel, fieldCls } from "@/components/cockpit/ui";
import { Button } from "@/components/ui/button";

export const Route = createFileRoute("/_authenticated/mys_/klantplan")({
  head: () => ({ meta: [
    { title: "Klantplan — MindYourSteps" }, { name: "description", content: "Stel een sales traject en workflow-voorstel samen per klant." },
    { property: "og:title", content: "Klantplan — MindYourSteps" }, { property: "og:description", content: "Sales traject en workflows per klant." },
    { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary" },
  ] }),
  loader: ({ context }) => context.queryClient.ensureQueryData(leadsQuery),
  component: Klantplan,
});

function Klantplan() {
  const { data: leads } = useSuspenseQuery(leadsQuery);
  const update = useUpdate("leads");
  const [leadId, setLeadId] = useState("");
  const [sector, setSector] = useState("");
  const [web, setWeb] = useState(false);
  const [pains, setPains] = useState<Pain[]>(["lead"]);
  const [ch, setCh] = useState<string[]>(["SMS", "E-mail"]);
  const lead = leads.find((l) => l.id === leadId);
  const plan = buildPlan({ name: lead?.business ?? "", sector: sector || lead?.sector || "", hasWebsite: web, pains, channels: ch, ai: "Anthropic" });
  const tog = <T,>(a: T[], v: T) => (a.includes(v) ? a.filter((x) => x !== v) : [...a, v]);
  const chip = (on: boolean) => `rounded-full border px-3 py-1 text-xs ${on ? "border-ring bg-accent text-foreground" : "border-border text-muted-foreground hover:text-foreground"}`;
  const second = plan.steps[1];
  return (
    <>
      <PageHead kicker="MindYourSteps" title="Klantplan" sub="Stel op basis van de situatie van een klant een sales traject en workflow-voorstel samen." />
      <div className="grid gap-4 lg:grid-cols-[22rem_minmax(0,1fr)]">
        <Panel title="Situatie">
          <div className="space-y-4 text-xs text-muted-foreground">
            <label className="block">Lead<select className={fieldCls} value={leadId} onChange={(e) => setLeadId(e.target.value)}>
              <option value="">— geen lead —</option>{leads.map((l) => <option key={l.id} value={l.id}>{l.business}</option>)}</select></label>
            <label className="block">Sector<input className={fieldCls} value={sector} placeholder={lead?.sector || "bv. zonwering"} onChange={(e) => setSector(e.target.value)} /></label>
            <div>Heeft een website?<div className="mt-1 flex gap-1.5">
              <button className={chip(web)} onClick={() => setWeb(true)}>Ja</button><button className={chip(!web)} onClick={() => setWeb(false)}>Nee</button></div></div>
            <div>Pijnpunten<div className="mt-1 flex flex-col gap-1.5">{PAINS.map(([k, l]) => (
              <label key={k} className="flex items-center gap-2 text-sm text-foreground"><input type="checkbox" checked={pains.includes(k)} onChange={() => setPains(tog(pains, k))} />{l}</label>))}</div></div>
            <div>Kanalen<div className="mt-1 flex gap-1.5">{CHANNELS.map((c) => <button key={c} className={chip(ch.includes(c))} onClick={() => setCh(tog(ch, c))}>{c}</button>)}</div></div>
          </div>
        </Panel>
        <div className="space-y-4">
          <Panel title={`Traject${lead ? " · " + lead.business : ""}`} action={<div className="flex gap-2">
            <Button size="sm" variant="secondary" onClick={() => { void navigator.clipboard.writeText(plan.text); toast.success("Plan gekopieerd"); }}>Kopieer</Button>
            <Button size="sm" disabled={!lead} onClick={() => lead && second && update.mutate({ id: lead.id, patch: { next_action: `${second.d}: ${second.k[0] ?? ""}` } })}>Opslaan bij lead</Button></div>}>
            <ol className="relative space-y-4 border-l border-border pl-5">
              {plan.steps.map((s, i) => (
                <li key={s.d}><span className="absolute -left-2.5 grid size-5 place-items-center rounded-full bg-primary font-mono text-[10px] font-bold text-primary-foreground">{i + 1}</span>
                  <div className="font-semibold">{s.d} <span className="font-normal text-muted-foreground">– {s.t}</span></div>
                  <ul className="mt-1 list-disc space-y-0.5 pl-4 text-sm text-muted-foreground">{s.k.map((k) => <li key={k}>{k}</li>)}</ul></li>))}
            </ol>
          </Panel>
          <div className="grid gap-4 md:grid-cols-2">
            <Panel title="Workflows">{plan.workflows.length === 0 ? <p className="text-sm text-muted-foreground">Geen.</p> :
              <ul className="space-y-2 text-sm">{plan.workflows.map((w) => <li key={w[0]}><div className="font-medium">{w[0]}</div><div className="font-mono text-[11px] text-alg">/webhook/{w[1]}</div><div className="text-muted-foreground">{w[2]}</div></li>)}</ul>}</Panel>
            <Panel title="Vragen voor de diagnose"><ul className="list-disc space-y-1 pl-4 text-sm text-muted-foreground">{plan.questions.map((q) => <li key={q}>{q}</li>)}</ul></Panel>
          </div>
        </div>
      </div>
    </>
  );
}
