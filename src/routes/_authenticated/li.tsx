import { createFileRoute } from "@tanstack/react-router";
import { useSuspenseQuery } from "@tanstack/react-query";
import { useState, type FormEvent } from "react";
import { Area, AreaChart, CartesianGrid, ReferenceLine, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { Trash2 } from "lucide-react";
import { bookingsQuery, tradesQuery, useDelete, useInsert, useLiveSync } from "@/lib/data";
import { equityCurve, eur, totals, tradeStats } from "@/lib/finance";
import { Kpi, PageHead, Panel, fieldCls } from "@/components/cockpit/ui";
import { Button } from "@/components/ui/button";

export const Route = createFileRoute("/_authenticated/li")({
  head: () => ({
    meta: [
      { title: "Logic Investment — Hoofdcontroller" },
      { name: "description", content: "Tradingjournaal en resultaten van Logic Investment." },
      { property: "og:title", content: "Logic Investment — Hoofdcontroller" },
      { property: "og:description", content: "Tradingjournaal en resultaten van Logic Investment." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  loader: ({ context }) =>
    Promise.all([context.queryClient.ensureQueryData(tradesQuery), context.queryClient.ensureQueryData(bookingsQuery)]),
  component: Li,
});

function Li() {
  useLiveSync(["trades", "bookings"]);
  const { data: trades } = useSuspenseQuery(tradesQuery);
  const { data: bookings } = useSuspenseQuery(bookingsQuery);
  const s = tradeStats(trades);
  const t = totals(bookings, "li");
  const curve = equityCurve(trades);
  const del = useDelete("trades");
  return (
    <>
      <PageHead kicker="Bedrijf 02" title="Logic Investment" sub="Tradingjournaal: elke trade telt mee in je equity-curve." />
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Kpi label="Trades" value={String(s.n)} tone="li" sub={`${s.wins} winnaars`} />
        <Kpi label="Winrate" value={`${Math.round(s.winrate * 100)}%`} tone={s.winrate >= 0.5 ? "gain" : "loss"} />
        <Kpi label="Totaal R" value={`${s.totalR.toFixed(2)}R`} tone={s.totalR >= 0 ? "gain" : "loss"} sub={`gem. ${s.avgR.toFixed(2)}R per trade`} />
        <Kpi label="Trading P/L" value={eur(s.pnl)} tone={s.pnl >= 0 ? "gain" : "loss"} sub={`Boekingen netto ${eur(t.result)}`} />
      </div>
      <Panel title="Equity-curve (cumulatief R)" className="mt-4">
        <div className="h-72">
          {curve.length === 0 ? (
            <p className="grid h-full place-items-center text-sm text-muted-foreground">Log je eerste trade om de curve te zien.</p>
          ) : (
            <ResponsiveContainer>
              <AreaChart data={curve}>
                <defs>
                  <linearGradient id="eq" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="var(--li)" stopOpacity={0.45} />
                    <stop offset="100%" stopColor="var(--li)" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid stroke="var(--grid)" vertical={false} />
                <XAxis dataKey="date" stroke="var(--muted-foreground)" fontSize={11} tickLine={false} axisLine={false} />
                <YAxis stroke="var(--muted-foreground)" fontSize={11} tickLine={false} axisLine={false} width={40} />
                <ReferenceLine y={0} stroke="var(--border)" />
                <Tooltip contentStyle={{ background: "var(--popover)", border: "1px solid var(--border)", borderRadius: 8 }} />
                <Area type="monotone" dataKey="R" stroke="var(--li)" strokeWidth={2} fill="url(#eq)" />
              </AreaChart>
            </ResponsiveContainer>
          )}
        </div>
      </Panel>
      <TradeForm />
      <Panel title="Journaal" className="mt-4">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="text-left font-mono text-[11px] uppercase tracking-wider text-muted-foreground">
              <tr><th className="py-2">Datum</th><th>Instrument</th><th>Richting</th><th>Grade</th><th className="text-right">R</th><th className="text-right">P/L</th><th>Notitie</th><th /></tr>
            </thead>
            <tbody>
              {trades.length === 0 && <tr><td colSpan={8} className="py-6 text-center text-muted-foreground">Nog geen trades gelogd.</td></tr>}
              {trades.map((x) => (
                <tr key={x.id} className="border-t border-border">
                  <td className="py-2 font-mono text-xs">{x.traded_on}</td>
                  <td className="font-medium">{x.instrument}</td><td>{x.direction}</td><td>{x.grade}</td>
                  <td className={`text-right font-mono ${Number(x.r_result) >= 0 ? "text-gain" : "text-loss"}`}>{Number(x.r_result).toFixed(2)}</td>
                  <td className={`text-right font-mono ${Number(x.pnl) >= 0 ? "text-gain" : "text-loss"}`}>{eur(Number(x.pnl))}</td>
                  <td className="max-w-56 truncate text-muted-foreground">{x.note}</td>
                  <td className="text-right"><button aria-label="Verwijder trade" onClick={() => del.mutate(x.id)} className="p-1 text-muted-foreground hover:text-destructive"><Trash2 className="size-4" /></button></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Panel>
    </>
  );
}

function TradeForm() {
  const insert = useInsert("trades");
  const empty = { traded_on: new Date().toISOString().slice(0, 10), instrument: "", direction: "Long", grade: "A", r: "", pnl: "", note: "" };
  const [f, setF] = useState(empty);
  const set = (k: keyof typeof f) => (e: { target: { value: string } }) => setF({ ...f, [k]: e.target.value });
  function submit(e: FormEvent) {
    e.preventDefault();
    if (!f.instrument.trim()) return;
    insert.mutate(
      { traded_on: f.traded_on, instrument: f.instrument.toUpperCase(), direction: f.direction, grade: f.grade, r_result: parseFloat(f.r) || 0, pnl: parseFloat(f.pnl) || 0, note: f.note },
      { onSuccess: () => setF({ ...empty, traded_on: f.traded_on }) },
    );
  }
  return (
    <Panel title="Trade loggen" className="mt-4">
      <form onSubmit={submit} className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <label className="text-xs text-muted-foreground">Datum<input type="date" className={fieldCls} value={f.traded_on} onChange={set("traded_on")} /></label>
        <label className="text-xs text-muted-foreground">Instrument *<input required placeholder="bv. EURUSD" className={fieldCls} value={f.instrument} onChange={set("instrument")} /></label>
        <label className="text-xs text-muted-foreground">Richting<select className={fieldCls} value={f.direction} onChange={set("direction")}><option>Long</option><option>Short</option></select></label>
        <label className="text-xs text-muted-foreground">Grade<select className={fieldCls} value={f.grade} onChange={set("grade")}><option>A</option><option>A+</option><option>A++</option></select></label>
        <label className="text-xs text-muted-foreground">Resultaat in R<input type="number" step="0.01" placeholder="bv. 3 of -1" className={fieldCls} value={f.r} onChange={set("r")} /></label>
        <label className="text-xs text-muted-foreground">Winst/verlies (€)<input type="number" step="0.01" className={fieldCls} value={f.pnl} onChange={set("pnl")} /></label>
        <label className="text-xs text-muted-foreground sm:col-span-2">Notitie<input placeholder="Wat ging goed of fout?" className={fieldCls} value={f.note} onChange={set("note")} /></label>
        <Button type="submit" disabled={insert.isPending} className="lg:w-48">Trade opslaan</Button>
      </form>
    </Panel>
  );
}
