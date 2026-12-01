import { describe, expect, it } from "vitest";
import { equityCurve, monthly, totals, tradeStats } from "@/lib/finance";

const rows = [
  { company: "mys", kind: "in", amount: "1000", booked_on: "2026-11-03" },
  { company: "mys", kind: "uit", amount: 200, booked_on: "2026-12-01" },
  { company: "li", kind: "uit", amount: 50, booked_on: "2026-12-01" },
];

describe("finance", () => {
  it("result is income minus expenses, per company and overall", () => {
    expect(totals(rows)).toEqual({ income: 1000, expense: 250, result: 750 });
    expect(totals(rows, "mys").result).toBe(800);
    expect(totals(rows, "li").result).toBe(-50);
  });
  it("buckets bookings into the last 6 months", () => {
    const m = monthly(rows, new Date("2026-12-15T00:00:00Z"));
    expect(m).toHaveLength(6);
    expect(m.at(-1)?.uitgaven).toBe(250);
    expect(m.at(-2)?.inkomsten).toBe(1000);
  });
  it("trade stats: win rate and cumulative R", () => {
    const t = [
      { r_result: 3, pnl: 300, traded_on: "2026-12-02" },
      { r_result: -1, pnl: -100, traded_on: "2026-12-01" },
    ];
    expect(tradeStats(t)).toMatchObject({ n: 2, winrate: 0.5, totalR: 2, pnl: 200 });
    expect(equityCurve(t).map((p) => p.R)).toEqual([-1, 2]);
  });
});
