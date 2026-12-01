import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

export function Panel({ title, action, children, className }: { title?: string; action?: ReactNode; children: ReactNode; className?: string }) {
  return (
    <section className={cn("panel p-5", className)}>
      {title && (
        <div className="mb-4 flex items-center justify-between gap-3">
          <h2 className="font-mono text-xs uppercase tracking-[0.18em] text-muted-foreground">{title}</h2>
          {action}
        </div>
      )}
      {children}
    </section>
  );
}

export function Kpi({ label, value, tone, sub }: { label: string; value: string; tone?: "gain" | "loss" | "mys" | "li" | "alg"; sub?: string }) {
  const color = {
    gain: "text-gain",
    loss: "text-loss",
    mys: "text-mys",
    li: "text-li",
    alg: "text-alg",
  }[tone ?? "mys"];
  return (
    <div className="panel relative overflow-hidden p-5">
      <div className="font-mono text-[11px] uppercase tracking-[0.18em] text-muted-foreground">{label}</div>
      <div className={cn("mt-2 font-mono text-3xl font-semibold tabular-nums", tone ? color : "text-foreground")}>{value}</div>
      {sub && <div className="mt-1 text-xs text-muted-foreground">{sub}</div>}
    </div>
  );
}

export function PageHead({ kicker, title, sub }: { kicker: string; title: string; sub: string }) {
  return (
    <header className="mb-6">
      <div className="font-mono text-xs uppercase tracking-[0.2em] text-primary">{kicker}</div>
      <h1 className="mt-1 text-3xl font-semibold tracking-tight">{title}</h1>
      <p className="mt-1 text-sm text-muted-foreground">{sub}</p>
    </header>
  );
}

export const fieldCls =
  "h-10 w-full rounded-md border border-input bg-background/60 px-3 text-sm text-foreground outline-hidden focus-visible:ring-2 focus-visible:ring-ring";

export function LiveDot() {
  return (
    <span className="inline-flex items-center gap-2 font-mono text-[11px] uppercase tracking-widest text-gain">
      <span className="relative flex size-2">
        <span className="absolute inline-flex size-full animate-ping rounded-full bg-gain opacity-60" />
        <span className="relative inline-flex size-2 rounded-full bg-gain" />
      </span>
      Live sync
    </span>
  );
}
