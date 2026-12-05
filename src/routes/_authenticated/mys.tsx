import { createFileRoute } from "@tanstack/react-router";
import { useSuspenseQuery } from "@tanstack/react-query";
import { useState, type FormEvent } from "react";
import { Bar, BarChart, Cell, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { CalendarClock, GripVertical, Trash2, X } from "lucide-react";
import { STAGE_COLOR } from "@/lib/stages";
import { isActiveLead } from "@/lib/coldcalls";
import { bookingsQuery, leadsQuery, useDelete, useInsert, useLiveSync, useUpdate, type Lead } from "@/lib/data";
import { SERVICES, SOURCES, STAGES, eur, totals } from "@/lib/finance";
import { Kpi, PageHead, Panel, fieldCls } from "@/components/cockpit/ui";
import { Button } from "@/components/ui/button";

export const Route = createFileRoute("/_authenticated/mys")({
  validateSearch: (search: Record<string, unknown>): { stage?: string } =>
    typeof search["stage"] === "string" ? { stage: search["stage"] } : {},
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

const tip = { contentStyle: { background: "var(--popover)", border: "1px solid var(--border)", borderRadius: 8 }, cursor: { fill: "var(--grid)" } };

function Mys() {
  useLiveSync(["leads", "bookings"]);
  const { data: leads } = useSuspenseQuery(leadsQuery);
  const { data: bookings } = useSuspenseQuery(bookingsQuery);
  const t = totals(bookings, "mys");
  const clients = leads.filter((l) => l.stage === "Klant");
  const open = leads.filter(isActiveLead);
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
        <Pipeline leads={leads.filter((l) => !l.archived_reason)} />
      </Panel>

      <StageActions leads={leads.filter((l) => !l.archived_reason)} />

      <div className="mt-4 grid gap-4 lg:grid-cols-2">
        <Panel title="Leads per stage">
          <div className="h-56">
            <ResponsiveContainer>
              <BarChart data={STAGES.map((s) => ({ name: s, n: leads.filter((l) => !l.archived_reason && l.stage === s).length }))}>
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
      <LeadTable leads={leads.filter((l) => !l.archived_reason)} />
    </>
  );
}

function Pipeline({ leads }: { leads: Lead[] }) {
  const update = useUpdate("leads");
  const navigate = Route.useNavigate();
  const { stage: active } = Route.useSearch();
  const [over, setOver] = useState<string | null>(null);
  return (
    <div className="grid auto-cols-[minmax(13rem,1fr)] grid-flow-col gap-3 overflow-x-auto pb-2">
      {STAGES.map((s) => {
        const items = leads.filter((l) => l.stage === s);
        const value = items.reduce((t, l) => t + Number(l.value), 0);
        const color = STAGE_COLOR[s];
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
            className={`flex min-h-56 flex-col rounded-xl border p-2.5 transition-all ${over === s ? "scale-[1.01] border-ring" : active === s ? "border-ring/60" : "border-border/60"}`}
            style={{ background: `linear-gradient(180deg, color-mix(in oklab, ${color} 14%, transparent), transparent 55%)` }}
          >
            <button
              onClick={() => void navigate({ search: { stage: s }, hash: "acties" })}
              className="mb-3 flex items-center gap-2 rounded-lg px-1.5 py-1 text-left hover:bg-background/40"
            >
              <span className="size-2.5 rounded-full shadow-[0_0_10px_currentColor]" style={{ background: color, color }} />
              <span className="min-w-0 flex-1">
                <span className="block truncate text-sm font-semibold">{s}</span>
                <span className="block font-mono text-[10px] text-muted-foreground">{value ? eur(value) : "—"}</span>
              </span>
              <span className="grid size-7 place-items-center rounded-full font-mono text-xs font-bold" style={{ background: `color-mix(in oklab, ${color} 25%, transparent)`, color }}>{items.length}</span>
            </button>
            <div className="flex flex-1 flex-col gap-2">
              {items.length === 0 && <div className="grid flex-1 place-items-center rounded-lg border border-dashed border-border/70 text-xs text-muted-foreground">Sleep hierheen</div>}
              {items.map((l) => (
                <div
                  key={l.id}
                  draggable
                  onDragStart={(e) => e.dataTransfer.setData("text/plain", l.id)}
                  className="group cursor-grab rounded-lg border border-border/70 bg-card/90 p-2.5 text-sm shadow-sm transition-all hover:-translate-y-0.5 hover:border-ring/50 hover:shadow-lg active:cursor-grabbing"
                  style={{ boxShadow: `inset 3px 0 0 ${color}` }}
                >
                  <div className="flex items-start gap-1">
                    <div className="min-w-0 flex-1">
                      <div className="truncate font-medium">{l.business}</div>
                      <div className="truncate text-xs text-muted-foreground">{l.service}{Number(l.value) ? ` · ${eur(Number(l.value))}` : ""}</div>
                    </div>
                    <GripVertical className="size-4 shrink-0 text-muted-foreground/50" />
                  </div>
                  {l.next_action && (
                    <div className="mt-2 flex items-center gap-1 truncate rounded-md bg-background/60 px-1.5 py-1 text-[11px] text-alg">
                      <CalendarClock className="size-3 shrink-0" /><span className="truncate">{l.next_action}</span>
                    </div>
                  )}
                </div>
              ))}
            </div>
          </div>
        );
      })}
    </div>
  );
}

function StageActions({ leads }: { leads: Lead[] }) {
  const { stage } = Route.useSearch();
  const navigate = Route.useNavigate();
  const update = useUpdate("leads");
  if (!stage) return null;
  const list = leads.filter((l) => l.stage === stage)
    .sort((a, b) => (a.next_action_date ?? "9999").localeCompare(b.next_action_date ?? "9999"));
  const today = new Date().toISOString().slice(0, 10);
  return (
    <div id="acties" className="scroll-mt-20">
      <Panel
        title={`Acties · ${stage} (${list.length})`}
        className="mt-4"
        action={<button aria-label="Sluit acties" onClick={() => void navigate({ search: {} })} className="text-muted-foreground hover:text-foreground"><X className="size-4" /></button>}
      >
        <div className="mb-3 flex flex-wrap gap-1.5">
          {STAGES.map((s) => (
            <button key={s} onClick={() => void navigate({ search: { stage: s } })}
              className={`rounded-full border px-3 py-1 text-xs ${s === stage ? "border-ring bg-accent text-foreground" : "border-border text-muted-foreground hover:text-foreground"}`}>
              {s} · {leads.filter((l) => l.stage === s).length}
            </button>
          ))}
        </div>
        {list.length === 0 && <p className="py-4 text-sm text-muted-foreground">Geen leads in deze fase.</p>}
        <ul className="divide-y divide-border">
          {list.map((l) => {
            const late = l.next_action_date && l.next_action_date < today;
            return (
              <li key={l.id} className="grid gap-2 py-3 sm:grid-cols-[minmax(0,12rem)_minmax(0,1fr)_9rem] sm:items-center">
                <div className="min-w-0">
                  <div className="truncate font-medium">{l.business}</div>
                  <div className="truncate text-xs text-muted-foreground">{[l.contact, l.service].filter(Boolean).join(" · ")}</div>
                </div>
                <input
                  aria-label={`Volgende actie voor ${l.business}`}
                  placeholder="Volgende actie, bv. offerte sturen"
                  defaultValue={l.next_action}
                  key={`${l.id}-${l.next_action}`}
                  onBlur={(e) => e.target.value !== l.next_action && update.mutate({ id: l.id, patch: { next_action: e.target.value } })}
                  className={fieldCls}
                />
                <input
                  type="date"
                  aria-label={`Actiedatum voor ${l.business}`}
                  value={l.next_action_date ?? ""}
                  onChange={(e) => update.mutate({ id: l.id, patch: { next_action_date: e.target.value || null } })}
                  className={`${fieldCls} ${late ? "border-loss text-loss" : ""}`}
                />
              </li>
            );
          })}
        </ul>
      </Panel>
    </div>
  );
}

function LeadForm() {
  const insert = useInsert("leads");
  const empty = { business: "", contact: "", sector: "", source: "Instagram", stage: "Prospect", service: "Website", problem: "", value: "", next_action: "" };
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
        <label className="text-xs text-muted-foreground sm:col-span-2 lg:col-span-4">Volgende actie<input className={fieldCls} value={f.next_action} onChange={set("next_action")} placeholder="bv. bellen voor diagnosegesprek" /></label>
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
