import { createFileRoute } from "@tanstack/react-router";
import { useSuspenseQuery } from "@tanstack/react-query";
import { useState, type FormEvent } from "react";
import { Bar, BarChart, Cell, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { Trash2 } from "lucide-react";
import { bookingsQuery, leadsQuery, useDelete, useInsert, useLiveSync, useUpdate, type Lead } from "@/lib/data";
import { SERVICES, SOURCES, STAGES, eur, totals } from "@/lib/finance";
import { Kpi, PageHead, Panel, fieldCls } from "@/components/cockpit/ui";
import { Button } from "@/components/ui/button";

export const Route = createFileRoute("/_authenticated/mys")({
  head: () => ({
    meta: [
      { title: "MindYourSteps — Hoofdcontroller" },
      { name: "description", content: "Leads, pipeline en klanten van MindYourSteps." },
      { property: "og:title", content: "MindYourSteps — Hoofdcontroller" },
      { property: "og:description", content: "Leads, pipeline en klanten van MindYourSteps." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  loader: ({ context }) =>
    Promise.all([context.queryClient.ensureQueryData(leadsQuery), context.queryClient.ensureQueryData(bookingsQuery)]),
  component: Mys,
});

const STAGE_COLOR: Record<string, string> = {
  Prospect: "var(--li)", Outreach: "var(--chart-4)", Gesprek: "var(--alg)", Diagnose: "var(--chart-5)",
  Voorstel: "var(--primary)", Klant: "var(--gain)", Verloren: "var(--loss)",
};
const tip = { contentStyle: { background: "var(--popover)", border: "1px solid var(--border)", borderRadius: 8 }, cursor: { fill: "var(--grid)" } };

function Mys() {
  useLiveSync(["leads", "bookings"]);
  const { data: leads } = useSuspenseQuery(leadsQuery);
  const { data: bookings } = useSuspenseQuery(bookingsQuery);
  const t = totals(bookings, "mys");
  const clients = leads.filter((l) => l.stage === "Klant");
  const open = leads.filter((l) => l.stage !== "Klant" && l.stage !== "Verloren");
  const pipelineValue = open.reduce((s, l) => s + Number(l.value), 0);
  const conv = leads.length ? Math.round((clients.length / leads.length) * 100) : 0;
  const bySource = SOURCES.map((s) => ({ name: s, n: leads.filter((l) => l.source === s).length }));

  return (
    <>
      <PageHead kicker="Bedrijf 01" title="MindYourSteps" sub="Van eerste contact tot vaste klant — sleep leads door de pipeline." />
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Kpi label="Leads" value={String(leads.length)} tone="mys" sub={`${open.length} open`} />
        <Kpi label="Klanten" value={String(clients.length)} tone="gain" sub={`${conv}% conversie`} />
        <Kpi label="Pipeline-waarde" value={eur(pipelineValue)} tone="li" />
        <Kpi label="Resultaat" value={eur(t.result)} tone={t.result >= 0 ? "gain" : "loss"} sub={`${eur(t.income)} in · ${eur(t.expense)} uit`} />
      </div>

      <Panel title="Pipeline" className="mt-4">
        <Pipeline leads={leads} />
      </Panel>

      <div className="mt-4 grid gap-4 lg:grid-cols-2">
        <Panel title="Leads per stage">
          <div className="h-56">
            <ResponsiveContainer>
              <BarChart data={STAGES.map((s) => ({ name: s, n: leads.filter((l) => l.stage === s).length }))}>
                <XAxis dataKey="name" stroke="var(--muted-foreground)" fontSize={11} tickLine={false} axisLine={false} />
                <YAxis allowDecimals={false} stroke="var(--muted-foreground)" fontSize={11} tickLine={false} axisLine={false} width={28} />
                <Tooltip {...tip} />
                <Bar dataKey="n" name="Leads" radius={[4, 4, 0, 0]}>
                  {STAGES.map((s) => <Cell key={s} fill={STAGE_COLOR[s]} />)}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </Panel>
        <Panel title="Bron van leads">
          <div className="h-56">
            <ResponsiveContainer>
              <BarChart data={bySource} layout="vertical">
                <XAxis type="number" allowDecimals={false} stroke="var(--muted-foreground)" fontSize={11} tickLine={false} axisLine={false} />
                <YAxis type="category" dataKey="name" stroke="var(--muted-foreground)" fontSize={12} tickLine={false} axisLine={false} width={80} />
                <Tooltip {...tip} />
                <Bar dataKey="n" name="Leads" fill="var(--mys)" radius={[0, 4, 4, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </Panel>
      </div>

      <LeadForm />
      <LeadTable leads={leads} />
    </>
  );
}

function Pipeline({ leads }: { leads: Lead[] }) {
  const update = useUpdate("leads");
  const [over, setOver] = useState<string | null>(null);
  return (
    <div className="flex gap-3 overflow-x-auto pb-2">
      {STAGES.map((s) => {
        const items = leads.filter((l) => l.stage === s);
        return (
          <div
            key={s}
            onDragOver={(e) => { e.preventDefault(); setOver(s); }}
            onDragLeave={() => setOver(null)}
            onDrop={(e) => {
              e.preventDefault(); setOver(null);
              const id = e.dataTransfer.getData("text/plain");
              if (id) update.mutate({ id, patch: { stage: s, updated_at: new Date().toISOString() } });
            }}
            className={`min-h-40 min-w-44 flex-1 rounded-lg bg-background/50 p-2 transition-colors ${over === s ? "ring-2 ring-ring" : ""}`}
            style={{ borderTop: `3px solid ${STAGE_COLOR[s]}` }}
          >
            <div className="mb-2 flex items-center justify-between px-1 text-xs">
              <span className="font-mono uppercase tracking-wider text-muted-foreground">{s}</span>
              <span className="font-mono font-semibold">{items.length}</span>
            </div>
            {items.map((l) => (
              <div
                key={l.id}
                draggable
                onDragStart={(e) => e.dataTransfer.setData("text/plain", l.id)}
                className="mb-2 cursor-grab rounded-md border border-border bg-card p-2 text-sm active:cursor-grabbing"
              >
                <div className="truncate font-medium">{l.business}</div>
                <div className="truncate text-xs text-muted-foreground">{l.service}{Number(l.value) ? ` · ${eur(Number(l.value))}` : ""}</div>
              </div>
            ))}
          </div>
        );
      })}
    </div>
  );
}

function LeadForm() {
  const insert = useInsert("leads");
  const empty = { business: "", contact: "", sector: "", source: "Instagram", stage: "Prospect", service: "Website", problem: "", value: "" };
  const [f, setF] = useState(empty);
  const set = (k: keyof typeof f) => (e: { target: { value: string } }) => setF({ ...f, [k]: e.target.value });
  function submit(e: FormEvent) {
    e.preventDefault();
    if (!f.business.trim()) return;
    insert.mutate({ ...f, value: parseFloat(f.value) || 0 }, { onSuccess: () => setF(empty) });
  }
  return (
    <Panel title="Lead toevoegen" className="mt-4">
      <form onSubmit={submit} className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <label className="text-xs text-muted-foreground">Bedrijf *<input required className={fieldCls} value={f.business} onChange={set("business")} /></label>
        <label className="text-xs text-muted-foreground">Contactpersoon<input className={fieldCls} value={f.contact} onChange={set("contact")} /></label>
        <label className="text-xs text-muted-foreground">Sector<input className={fieldCls} value={f.sector} onChange={set("sector")} /></label>
        <label className="text-xs text-muted-foreground">Waarde (€)<input type="number" min="0" className={fieldCls} value={f.value} onChange={set("value")} /></label>
        <label className="text-xs text-muted-foreground">Bron<select className={fieldCls} value={f.source} onChange={set("source")}>{SOURCES.map((s) => <option key={s}>{s}</option>)}</select></label>
        <label className="text-xs text-muted-foreground">Stage<select className={fieldCls} value={f.stage} onChange={set("stage")}>{STAGES.map((s) => <option key={s}>{s}</option>)}</select></label>
        <label className="text-xs text-muted-foreground">Dienst<select className={fieldCls} value={f.service} onChange={set("service")}>{SERVICES.map((s) => <option key={s}>{s}</option>)}</select></label>
        <label className="text-xs text-muted-foreground">Probleem<input className={fieldCls} value={f.problem} onChange={set("problem")} /></label>
        <Button type="submit" disabled={insert.isPending} className="sm:col-span-2 lg:col-span-4 lg:w-48">Lead opslaan</Button>
      </form>
    </Panel>
  );
}

function LeadTable({ leads }: { leads: Lead[] }) {
  const update = useUpdate("leads");
  const del = useDelete("leads");
  return (
    <Panel title="Alle leads" className="mt-4">
      <div className="overflow-x-auto">
        <table className="w-full text-sm">
          <thead className="text-left font-mono text-[11px] uppercase tracking-wider text-muted-foreground">
            <tr><th className="py-2">Bedrijf</th><th>Contact</th><th>Bron</th><th>Dienst</th><th>Probleem</th><th>Stage</th><th /></tr>
          </thead>
          <tbody>
            {leads.length === 0 && <tr><td colSpan={7} className="py-6 text-center text-muted-foreground">Nog geen leads.</td></tr>}
            {leads.map((l) => (
              <tr key={l.id} className="border-t border-border">
                <td className="py-2 font-medium">{l.business}<div className="text-xs text-muted-foreground">{l.sector}</div></td>
                <td>{l.contact}</td><td>{l.source}</td><td>{l.service}</td>
                <td className="max-w-56 truncate text-muted-foreground">{l.problem}</td>
                <td>
                  <select aria-label={`Stage van ${l.business}`} className="rounded-md border border-input bg-background/60 px-2 py-1 text-xs" value={l.stage}
                    onChange={(e) => update.mutate({ id: l.id, patch: { stage: e.target.value, updated_at: new Date().toISOString() } })}>
                    {STAGES.map((s) => <option key={s}>{s}</option>)}
                  </select>
                </td>
                <td className="text-right"><button aria-label={`Verwijder ${l.business}`} onClick={() => del.mutate(l.id)} className="p-1 text-muted-foreground hover:text-destructive"><Trash2 className="size-4" /></button></td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </Panel>
  );
}
