import { createFileRoute, Link } from "@tanstack/react-router";
import { useSuspenseQuery } from "@tanstack/react-query";
import { Bar, BarChart, Cell, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { CalendarClock, Trash2, X } from "lucide-react";
import { STAGE_COLOR } from "@/lib/stages";
import { isActiveLead } from "@/lib/coldcalls";
import { bookingsQuery, leadsQuery, useDelete, useLiveSync, useUpdate, type Lead } from "@/lib/data";
import { SOURCES, STAGES, eur, totals } from "@/lib/finance";
import { Kpi, PageHead, Panel, fieldCls } from "@/components/cockpit/ui";
import { Button } from "@/components/ui/button";

export const Route = createFileRoute("/_authenticated/mys")({
  validateSearch: (search: Record<string, unknown>): { stage?: string } =>
    typeof search["stage"] === "string" ? { stage: search["stage"] } : {},
  head: () => ({
    meta: [
      { title: "MindYourSteps — Companies" },
      { name: "description", content: "Leads, pipeline en klanten van MindYourSteps." },
      { property: "og:title", content: "MindYourSteps — Companies" },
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
      <PageHead kicker="Bedrijf 01" title="MindYourSteps" sub="Je resultaten en wat er nog moet gebeuren, in één oogopslag." />
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Kpi label="Leads" value={String(leads.length)} tone="mys" sub={`${open.length} open`} />
        <Kpi label="Klanten" value={String(clients.length)} tone="gain" sub={`${conv}% conversie`} />
        <Kpi label="Pipeline-waarde" value={eur(pipelineValue)} tone="li" />
        <Kpi label="Resultaat" value={eur(t.result)} tone={t.result >= 0 ? "gain" : "loss"} sub={`${eur(t.income)} in · ${eur(t.expense)} uit`} />
      </div>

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

      <div className="mt-4 grid gap-4 lg:grid-cols-[minmax(0,3fr)_minmax(0,2fr)]">
        <Todo leads={leads.filter((l) => !l.archived_reason)} />
        <Panel title="Pipeline">
          <Pipeline leads={leads.filter((l) => !l.archived_reason)} />
        </Panel>
      </div>

      <StageActions leads={leads.filter((l) => !l.archived_reason)} />

      <div className="mt-4"><Button asChild><Link to="/mys/klantplan" search={{}}>Nieuwe lead & klantplan</Link></Button></div>
      <LeadTable leads={leads.filter((l) => !l.archived_reason)} />
    </>
  );
}

function Pipeline({ leads }: { leads: Lead[] }) {
  const navigate = Route.useNavigate();
  const { stage: active } = Route.useSearch();
  const max = Math.max(1, ...STAGES.map((s) => leads.filter((l) => l.stage === s).length));
  return (
    <ul className="space-y-1.5">
      {STAGES.map((s) => {
        const items = leads.filter((l) => l.stage === s);
        const value = items.reduce((t, l) => t + Number(l.value), 0);
        const color = STAGE_COLOR[s];
        return (
          <li key={s}>
            <button
              onClick={() => void navigate({ search: { stage: s }, hash: "acties" })}
              className={`grid w-full grid-cols-[6rem_minmax(0,1fr)_auto] items-center gap-3 rounded-lg px-2 py-1.5 text-left text-sm transition-colors hover:bg-accent ${active === s ? "bg-accent" : ""}`}
            >
              <span className="truncate font-medium">{s}</span>
              <span className="h-2 overflow-hidden rounded-full bg-muted">
                <span className="block h-full rounded-full transition-all" style={{ width: `${(items.length / max) * 100}%`, background: color }} />
              </span>
              <span className="font-mono text-xs tabular-nums text-muted-foreground"><span className="text-foreground">{items.length}</span>{value ? ` · ${eur(value)}` : ""}</span>
            </button>
          </li>
        );
      })}
    </ul>
  );
}

function Todo({ leads }: { leads: Lead[] }) {
  const today = new Date().toISOString().slice(0, 10);
  const list = leads.filter((l) => l.next_action.trim() && l.stage !== "Klant" && l.stage !== "Verloren")
    .sort((a, b) => (a.next_action_date ?? "9999").localeCompare(b.next_action_date ?? "9999"));
  return (
    <Panel title={`Wat moet er nog gebeuren (${list.length})`}>
      {list.length === 0 && <p className="py-4 text-sm text-muted-foreground">Geen open acties. Zet een volgende actie bij een lead via de pipeline.</p>}
      <ul className="divide-y divide-border">
        {list.slice(0, 8).map((l) => {
          const late = l.next_action_date && l.next_action_date < today;
          return (
            <li key={l.id} className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3 py-2.5">
              <div className="min-w-0">
                <div className="truncate text-sm font-medium">{l.next_action}</div>
                <div className="truncate text-xs text-muted-foreground">{l.business} · {l.stage}</div>
              </div>
              <span className={`flex items-center gap-1 font-mono text-xs ${late ? "text-loss" : "text-muted-foreground"}`}>
                <CalendarClock className="size-3.5" />{l.next_action_date ?? "geen datum"}
              </span>
            </li>
          );
        })}
      </ul>
    </Panel>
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
                <td className="py-2 font-medium"><Link to="/mys/klantplan" search={{ lead: l.id }} className="hover:text-primary">{l.business}</Link><div className="text-xs text-muted-foreground">{l.sector}</div></td>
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
