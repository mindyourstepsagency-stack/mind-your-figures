import { createContext, useCallback, useContext, useEffect, useRef, useState, type ReactNode } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Lock, Play, Square, Timer } from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { activeSeconds, fmtDuration, isIdle } from "@/lib/timer";
import { cn } from "@/lib/utils";

type Ctx = { running: boolean; seconds: number; start: () => void; stop: (reason?: "idle") => void };
const TimerCtx = createContext<Ctx | null>(null);
export const useWorkTimer = () => {
  const c = useContext(TimerCtx);
  if (!c) throw new Error("WorkTimerProvider missing");
  return c;
};

function startOfToday() {
  const d = new Date();
  d.setHours(0, 0, 0, 0);
  return d.toISOString();
}

const todayQuery = {
  queryKey: ["work_sessions", "today"],
  queryFn: async () => {
    const { data, error } = await supabase.from("work_sessions").select("id,seconds,ended_at").gte("started_at", startOfToday());
    if (error) throw error;
    return data;
  },
};

export function WorkTimerProvider({ children }: { children: ReactNode }) {
  const qc = useQueryClient();
  const [running, setRunning] = useState(false);
  const [seconds, setSeconds] = useState(0);
  const session = useRef<{ id: string; start: number } | null>(null);
  const last = useRef(Date.now());

  const save = useCallback(async (end: boolean) => {
    const s = session.current;
    if (!s) return;
    const secs = activeSeconds(s.start, Date.now(), last.current);
    await supabase
      .from("work_sessions")
      .update({ seconds: secs, ...(end ? { ended_at: new Date(Math.min(Date.now(), s.start + secs * 1000)).toISOString() } : {}) })
      .eq("id", s.id);
    void qc.invalidateQueries({ queryKey: ["work_sessions"] });
  }, [qc]);

  const stop = useCallback((reason?: "idle") => {
    if (!session.current) return;
    void save(true).then(() => { session.current = null; });
    setRunning(false);
    setSeconds(0);
    if (reason === "idle") toast.warning("Timer gestopt: 15 minuten geen activiteit. Zet hem weer aan om verder te werken.");
  }, [save]);

  const start = useCallback(async () => {
    const { data, error } = await supabase.from("work_sessions").insert({}).select("id,started_at").single();
    if (error || !data) { toast.error("Timer starten is niet gelukt."); return; }
    session.current = { id: data.id, start: Date.now() };
    last.current = Date.now();
    setRunning(true);
    void qc.invalidateQueries({ queryKey: ["work_sessions"] });
  }, [qc]);

  // Close sessions left open by a closed tab.
  useEffect(() => {
    void supabase.from("work_sessions").update({ ended_at: new Date().toISOString() }).is("ended_at", null);
  }, []);

  useEffect(() => {
    if (!running) return;
    const bump = () => { last.current = Date.now(); };
    const evs = ["mousemove", "mousedown", "keydown", "scroll", "touchstart", "wheel"] as const;
    evs.forEach((e) => window.addEventListener(e, bump, { passive: true }));
    const tick = setInterval(() => {
      const s = session.current;
      if (!s) return;
      if (isIdle(Date.now(), last.current)) { stop("idle"); return; }
      setSeconds(activeSeconds(s.start, Date.now(), last.current));
    }, 1000);
    const persist = setInterval(() => void save(false), 30_000);
    const unload = () => void save(true);
    window.addEventListener("beforeunload", unload);
    return () => {
      evs.forEach((e) => window.removeEventListener(e, bump));
      clearInterval(tick); clearInterval(persist);
      window.removeEventListener("beforeunload", unload);
    };
  }, [running, save, stop]);

  return <TimerCtx.Provider value={{ running, seconds, start: () => void start(), stop }}>{children}</TimerCtx.Provider>;
}

export function WorkTimerWidget({ compact }: { compact?: boolean }) {
  const { running, seconds, start, stop } = useWorkTimer();
  const { data } = useQuery(todayQuery);
  const savedToday = (data ?? []).filter((r) => r.ended_at).reduce((s, r) => s + r.seconds, 0);
  const today = savedToday + seconds;
  if (compact) {
    return (
      <button onClick={running ? () => stop() : start} aria-label={running ? "Stop werken" : "Start werken"}
        className={cn("flex items-center gap-1.5 rounded-md px-2 py-1 font-mono text-xs", running ? "bg-gain/15 text-gain" : "bg-muted text-muted-foreground")}>
        <Timer className="size-3.5" />{fmtDuration(running ? seconds : today)}
      </button>
    );
  }
  return (
    <div className={cn("rounded-lg border p-3", running ? "border-gain/40 bg-gain/5" : "border-border bg-background/40")}>
      <div className="flex items-center justify-between font-mono text-[10px] uppercase tracking-[0.18em] text-muted-foreground">
        <span>Werktimer</span>
        <span className={cn("inline-flex items-center gap-1.5", running ? "text-gain" : "")}>
          <span className={cn("size-1.5 rounded-full", running ? "animate-pulse bg-gain" : "bg-muted-foreground")} />
          {running ? "Actief" : "Uit"}
        </span>
      </div>
      <div className="mt-2 font-mono text-2xl font-semibold tabular-nums">{fmtDuration(seconds)}</div>
      <div className="text-xs text-muted-foreground">Vandaag: {fmtDuration(today)}</div>
      <button
        role="switch"
        aria-checked={running}
        aria-label="Werken aan/uit"
        onClick={running ? () => stop() : start}
        className={cn("mt-3 flex w-full items-center justify-center gap-2 rounded-md py-2 text-sm font-medium transition-colors",
          running ? "bg-loss/15 text-loss hover:bg-loss/25" : "bg-primary text-primary-foreground hover:bg-primary/90")}
      >
        {running ? <><Square className="size-3.5" /> Stop werken</> : <><Play className="size-3.5" /> Start werken</>}
      </button>
      <p className="mt-2 text-[11px] leading-snug text-muted-foreground">Stopt vanzelf na 15 min zonder activiteit.</p>
    </div>
  );
}

/** Locks the cockpit until the timer is switched on. */
export function WorkGate({ children }: { children: ReactNode }) {
  const { running, start } = useWorkTimer();
  return (
    <div className="relative">
      <div className={cn(!running && "pointer-events-none select-none blur-sm")} aria-hidden={!running}>{children}</div>
      {!running && (
        <div className="absolute inset-0 z-20 flex items-start justify-center pt-32">
          <div className="panel max-w-sm p-6 text-center shadow-2xl">
            <Lock className="mx-auto size-6 text-primary" />
            <h2 className="mt-3 text-lg font-semibold">Dashboard vergrendeld</h2>
            <p className="mt-1 text-sm text-muted-foreground">Zet de werktimer aan om te werken. De tijd loopt dan mee en stopt na 15 minuten zonder activiteit.</p>
            <button onClick={start} className="mt-4 inline-flex items-center gap-2 rounded-md bg-primary px-4 py-2 text-sm font-medium text-primary-foreground hover:bg-primary/90">
              <Play className="size-4" /> Start werken
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
