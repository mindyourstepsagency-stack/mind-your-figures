import { createFileRoute } from "@tanstack/react-router";
import { useSuspenseQuery } from "@tanstack/react-query";
import { useState, type FormEvent } from "react";
import { Bar, BarChart, CartesianGrid, Cell, Pie, PieChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { Trash2 } from "lucide-react";
import { bookingsQuery, leadsQuery, tradesQuery, useDelete, useInsert, useLiveSync } from "@/lib/data";
import { COMPANIES, eur, monthly, totals, tradeStats, type Company } from "@/lib/finance";
import { Kpi, PageHead, Panel, fieldCls } from "@/components/cockpit/ui";
import { Button } from "@/components/ui/button";

export const Route = createFileRoute("/_authenticated/overzicht")({
  head: () => ({
    meta: [
      { title: "Overzicht — Hoofdcontroller" },
      { name: "description", content: "Alle bedrijven in één cockpit: inkomsten, uitgaven en resultaat." },
      { property: "og:title", content: "Overzicht — Hoofdcontroller" },
      { property: "og:description", content: "Alle bedrijven in één cockpit." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  loader: ({ context }) =>
    Promise.all([
      context.queryClient.ensureQueryData(bookingsQuery),
      context.queryClient.ensureQueryData(leadsQuery),
      context.queryClient.ensureQueryData(tradesQuery),
    ]),
  component: Overview,
});

const tip = {
  contentStyle: { background: "var(--popover)", border: "1px solid var(--border)", borderRadius: 8, color: "var(--foreground)" },
  cursor: { fill: "var(--grid)" },
};

function Overview() {
  useLiveSync(["bookings", "leads", "trades"]);
  const { data: bookings } = useSuspenseQuery(bookingsQuery);
  const { data: leads } = useSuspenseQuery(leadsQuery);
  const { data: trades } = useSuspenseQuery(tradesQuery);
  const all = totals(bookings);
  const months = monthly(bookings, new Date());
  const ts = tradeStats(trades);
  const clients = leads.filter((l) => l.stage === "Klant").length;
  const split = (["mys", "li", "alg"] as Company[]).map((c) => ({ name: COMPANIES[c], c, value: totals(bookings, c).expense }));

  return (
    <>
      <PageHead kicker="Hoofdcontroller" title="Overzicht" sub="Hoe alle bedrijven samen draaien — live bijgewerkt op elk apparaat." />
      <div className="grid gap-4 sm:grid-cols-3">
        <Kpi label="Inkomsten totaal" value={eur(all.income)} tone="gain" />
        <Kpi label="Uitgaven totaal" value={eur(all.expense)} tone="loss" />
        <Kpi label="Resultaat" value={eur(all.result)} tone={all.result >= 0 ? "gain" : "loss"} />
      </div>

      <div className="mt-4 grid gap-4 lg:grid-cols-3">
        {(["mys", "li", "alg"] as Company[]).map((c) => {
          const t = totals(bookings, c);
          const sub =
            c === "mys" ? `${leads.length} leads · ${clients} klanten` : c === "li" ? `${ts.n} trades · ${eur(ts.pnl)} trading` : "Kosten voor beide bedrijven";
          return (
            <div key={c} className="panel p-5" style={{ borderTop: `2px solid var(--${c})` }}>
              <div className="flex items-baseline justify-between">
                <h3 className="font-semibold">{COMPANIES[c]}</h3>
                <span className="text-xs text-muted-foreground">{sub}</span>
              </div>
              <dl className="mt-4 grid grid-cols-3 gap-2 font-mono text-sm tabular-nums">
                <div><dt className="text-[10px] uppercase text-muted-foreground">In</dt><dd className="text-gain">{eur(t.income)}</dd></div>
                <div><dt className="text-[10px] uppercase text-muted-foreground">Uit</dt><dd className="text-loss">{eur(t.expense)}</dd></div>
                <div><dt className="text-[10px] uppercase text-muted-foreground">Netto</dt><dd>{eur(t.result)}</dd></div>
              </dl>
            </div>
          );
        })}
      </div>

      <div className="mt-4 grid gap-4 lg:grid-cols-[minmax(0,2fr)_minmax(0,1fr)]">
        <Panel title="Laatste 6 maanden">
          <div className="h-64">
            <ResponsiveContainer>
              <BarChart data={months} barGap={4}>
                <CartesianGrid stroke="var(--grid)" vertical={false} />
                <XAxis dataKey="label" stroke="var(--muted-foreground)" tickLine={false} axisLine={false} fontSize={12} />
                <YAxis stroke="var(--muted-foreground)" tickLine={false} axisLine={false} fontSize={12} width={60} tickFormatter={(v: number) => eur(v)} />
                <Tooltip {...tip} formatter={(v: number) => eur(v)} />
                <Bar dataKey="inkomsten" fill="var(--gain)" radius={[4, 4, 0, 0]} />
                <Bar dataKey="uitgaven" fill="var(--loss)" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </Panel>
        <Panel title="Uitgaven per bedrijf">
          <div className="h-64">
            {all.expense === 0 ? (
              <p className="grid h-full place-items-center text-sm text-muted-foreground">Nog geen uitgaven geboekt.</p>
            ) : (
              <ResponsiveContainer>
                <PieChart>
                  <Pie data={split} dataKey="value" nameKey="name" innerRadius={60} outerRadius={95} paddingAngle={3} stroke="none">
                    {split.map((s) => <Cell key={s.c} fill={`var(--${s.c})`} />)}
                  </Pie>
                  <Tooltip {...tip} formatter={(v: number) => eur(v)} />
                </PieChart>
              </ResponsiveContainer>
            )}
          </div>
        </Panel>
      </div>

      <BookingForm />
      <BookingTable />
    </>
  );
}

function BookingForm() {
  const insert = useInsert("bookings");
  const [company, setCompany] = useState<Company>("mys");
  const [kind, setKind] = useState("in");
  const [description, setDescription] = useState("");
  const [amount, setAmount] = useState("");
  const [date, setDate] = useState(() => new Date().toISOString().slice(0, 10));
  function submit(e: FormEvent) {
    e.preventDefault();
    const a = parseFloat(amount);
    if (!(a > 0)) return;
    insert.mutate(
      { company, kind, description: description || "Boeking", amount: a, booked_on: date },
      { onSuccess: () => { setDescription(""); setAmount(""); } },
    );
  }
  return (
    <Panel title="Boeking toevoegen" className="mt-4">
      <form onSubmit={submit} className="grid gap-3 sm:grid-cols-2 lg:grid-cols-[1fr_0.8fr_1.6fr_0.9fr_1fr_auto] lg:items-end">
        <label className="text-xs text-muted-foreground">Bedrijf
          <select className={fieldCls} value={company} onChange={(e) => setCompany(e.target.value as Company)}>
            {Object.entries(COMPANIES).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
          </select>
        </label>
        <label className="text-xs text-muted-foreground">Soort
          <select className={fieldCls} value={kind} onChange={(e) => setKind(e.target.value)}>
            <option value="in">Inkomst</option><option value="uit">Uitgave</option>
          </select>
        </label>
        <label className="text-xs text-muted-foreground">Omschrijving
          <input className={fieldCls} value={description} onChange={(e) => setDescription(e.target.value)} />
        </label>
        <label className="text-xs text-muted-foreground">Bedrag (€)
          <input className={fieldCls} type="number" step="0.01" min="0" required value={amount} onChange={(e) => setAmount(e.target.value)} />
        </label>
        <label className="text-xs text-muted-foreground">Datum
          <input className={fieldCls} type="date" value={date} onChange={(e) => setDate(e.target.value)} />
        </label>
        <Button type="submit" disabled={insert.isPending} className="h-10">Toevoegen</Button>
      </form>
    </Panel>
  );
}

function BookingTable() {
  const { data } = useSuspenseQuery(bookingsQuery);
  const del = useDelete("bookings");
  return (
    <Panel title="Recente boekingen" className="mt-4">
      <div className="overflow-x-auto">
        <table className="w-full text-sm">
          <thead className="text-left font-mono text-[11px] uppercase tracking-wider text-muted-foreground">
            <tr><th className="py-2">Datum</th><th>Bedrijf</th><th>Omschrijving</th><th className="text-right">Bedrag</th><th /></tr>
          </thead>
          <tbody>
            {data.length === 0 && (
              <tr><td colSpan={5} className="py-6 text-center text-muted-foreground">Nog geen boekingen. Voeg hierboven je eerste toe.</td></tr>
            )}
            {data.slice(0, 50).map((b) => (
              <tr key={b.id} className="border-t border-border">
                <td className="py-2 font-mono text-xs">{b.booked_on}</td>
                <td><span className="inline-flex items-center gap-2"><span className="size-2 rounded-full" style={{ background: `var(--${b.company})` }} />{COMPANIES[b.company as Company]}</span></td>
                <td>{b.description}</td>
                <td className={`text-right font-mono tabular-nums ${b.kind === "in" ? "text-gain" : "text-loss"}`}>{b.kind === "in" ? "+" : "−"}{eur(Number(b.amount))}</td>
                <td className="text-right"><button aria-label="Verwijder boeking" onClick={() => del.mutate(b.id)} className="p-1 text-muted-foreground hover:text-destructive"><Trash2 className="size-4" /></button></td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </Panel>
  );
}
