export type Company = "mys" | "li" | "alg";
export const COMPANIES: Record<Company, string> = {
  mys: "MindYourSteps",
  li: "Logic Investment",
  alg: "Algemeen / gedeeld",
};

export interface BookingLike {
  company: string;
  kind: string;
  amount: number | string;
  booked_on: string;
}

export interface Totals {
  income: number;
  expense: number;
  result: number;
}

/** Sums income and expense, optionally for one company. Result = income − expense. */
export function totals(rows: BookingLike[], company?: Company): Totals {
  let income = 0;
  let expense = 0;
  for (const r of rows) {
    if (company && r.company !== company) continue;
    const a = Number(r.amount);
    if (r.kind === "in") income += a;
    else expense += a;
  }
  return { income, expense, result: income - expense };
}

/** Last `n` calendar months (oldest first) with income/expense per month. */
export function monthly(rows: BookingLike[], now: Date, n = 6) {
  const out: { key: string; label: string; inkomsten: number; uitgaven: number }[] = [];
  for (let i = n - 1; i >= 0; i--) {
    const d = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() - i, 1));
    const key = d.toISOString().slice(0, 7);
    const label = d.toLocaleDateString("nl-NL", { month: "short", timeZone: "UTC" });
    out.push({ key, label, inkomsten: 0, uitgaven: 0 });
  }
  for (const r of rows) {
    const m = out.find((o) => o.key === r.booked_on.slice(0, 7));
    if (!m) continue;
    if (r.kind === "in") m.inkomsten += Number(r.amount);
    else m.uitgaven += Number(r.amount);
  }
  return out;
}

export interface TradeLike {
  r_result: number | string;
  pnl: number | string;
  traded_on: string;
}

export function tradeStats(trades: TradeLike[]) {
  const n = trades.length;
  const wins = trades.filter((t) => Number(t.r_result) > 0).length;
  const totalR = trades.reduce((s, t) => s + Number(t.r_result), 0);
  const pnl = trades.reduce((s, t) => s + Number(t.pnl), 0);
  return { n, wins, winrate: n ? wins / n : 0, totalR, avgR: n ? totalR / n : 0, pnl };
}

/** Cumulative R curve, oldest trade first. */
export function equityCurve(trades: TradeLike[]) {
  const sorted = [...trades].sort((a, b) => a.traded_on.localeCompare(b.traded_on));
  let acc = 0;
  return sorted.map((t, i) => {
    acc += Number(t.r_result);
    return { i: i + 1, date: t.traded_on, R: Math.round(acc * 100) / 100 };
  });
}

export const STAGES = ["Prospect", "Outreach", "Gesprek", "Diagnose", "Voorstel", "Klant", "Verloren"] as const;
export const SOURCES = ["Instagram", "Website", "Outreach", "Referral", "Telefoon"] as const;
export const SERVICES = ["Website", "Booking", "Automations", "Onderhoud", "Nog te bepalen"] as const;

export const eur = (v: number) =>
  new Intl.NumberFormat("nl-NL", { style: "currency", currency: "EUR", maximumFractionDigits: 0 }).format(v);
