import { createFileRoute, Link, Outlet, redirect, useLocation, useNavigate } from "@tanstack/react-router";
import { useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { ArrowLeft, GraduationCap, Gauge, LineChart, LogOut, MessageSquare, PanelLeftClose, PanelLeftOpen, Sparkles } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { LiveDot } from "@/components/cockpit/ui";
import { WorkGate, WorkTimerProvider, WorkTimerWidget } from "@/components/cockpit/work-timer";
import { PipelineRail } from "@/components/cockpit/pipeline-rail";
import { Button } from "@/components/ui/button";

export const Route = createFileRoute("/_authenticated")({
  ssr: false,
  beforeLoad: async () => {
    const { data } = await supabase.auth.getUser();
    if (!data.user) throw redirect({ to: "/auth" });
    return { user: data.user };
  },
  component: Layout,
});

const NAV = [
  { to: "/overzicht", label: "Overzicht", icon: Gauge },
  { to: "/mys", label: "MindYourSteps", icon: Sparkles },
  { to: "/li", label: "Logic Investment", icon: LineChart },
  { to: "/cursus", label: "Cursus", icon: GraduationCap },
] as const;

function Layout() {
  const { user } = Route.useRouteContext();
  const { pathname } = useLocation();
  const qc = useQueryClient();
  const navigate = useNavigate();
  const [open, setOpen] = useState(true);
  const inMys = pathname.startsWith("/mys");
  const inLi = pathname === "/li" || pathname.startsWith("/li/");
  const company = inMys ? NAV.find((n) => n.to === "/mys") : inLi ? NAV.find((n) => n.to === "/li") : undefined;
  const nav = company ? [company] : NAV;
  async function signOut() {
    await qc.cancelQueries();
    qc.clear();
    await supabase.auth.signOut();
    void navigate({ to: "/auth", replace: true });
  }
  return (
    <WorkTimerProvider>
    <div className={`cockpit-bg min-h-screen md:grid ${open ? "md:grid-cols-[240px_minmax(0,1fr)]" : "md:grid-cols-[minmax(0,1fr)]"}`}>
      {!open && (
      <Button variant="outline" size="icon" onClick={() => setOpen(true)} aria-label="Zijkolom openen" title="Zijkolom openen" className="fixed left-3 top-3 z-40 hidden bg-sidebar text-muted-foreground hover:text-foreground md:flex"><PanelLeftOpen className="size-4" /></Button>
    )}
      <aside className={`${open ? "" : "md:hidden "}sticky top-0 z-30 flex gap-1 overflow-x-auto md:overflow-y-auto border-b border-sidebar-border bg-sidebar/90 p-3 backdrop-blur md:h-screen md:flex-col md:border-b-0 md:border-r md:p-4`}>
        <div className="mb-6 hidden items-start justify-between gap-2 px-2 md:flex">
          <div className="min-w-0">
            <div className="font-mono text-[11px] uppercase tracking-[0.25em] text-primary">{company ? "Bedrijf" : "Companies"}</div>
            <div className="truncate text-lg font-semibold">{company ? company.label : "Alle bedrijven"}</div>
          </div>
          <Button variant="ghost" size="icon" onClick={() => setOpen(false)} aria-label="Zijkolom sluiten" title="Zijkolom sluiten" className="size-7 shrink-0 text-muted-foreground hover:bg-sidebar-accent hover:text-foreground"><PanelLeftClose className="size-4" /></Button>
        </div>
        {company && (
          <Link to="/overzicht" className="flex items-center gap-3 whitespace-nowrap rounded-md px-3 py-2 text-xs text-muted-foreground hover:text-foreground"><ArrowLeft className="size-3.5" /> Alle bedrijven</Link>
        )}
        {nav.map((n) => (
          <Link
            key={n.to}
            to={n.to}
            className="flex items-center gap-3 whitespace-nowrap rounded-md px-3 py-2 text-sm text-muted-foreground transition-colors hover:bg-sidebar-accent hover:text-foreground"
            activeProps={{ className: "bg-sidebar-accent !text-foreground shadow-[inset_3px_0_0_var(--primary)]" }}
          >
            <n.icon className="size-4 shrink-0" />
            {n.label}
          </Link>
        ))}
        {company && <Link to={inMys ? "/mys/ai" : "/li/ai"} className="flex items-center gap-3 whitespace-nowrap rounded-md px-3 py-2 text-sm text-muted-foreground hover:bg-sidebar-accent hover:text-foreground" activeProps={{ className: "bg-sidebar-accent !text-foreground" }}><MessageSquare className="size-4 shrink-0" /> AI-assistent</Link>}
        <div className="mt-6 hidden space-y-5 md:block">
          <WorkTimerWidget />
          {inMys && <PipelineRail />}
        </div>
        <div className="ml-auto mt-auto hidden space-y-3 pt-4 px-2 md:ml-0 md:block">
          <LiveDot />
          <div className="truncate text-xs text-muted-foreground">{user.email}</div>
          <button onClick={signOut} className="flex items-center gap-2 text-xs text-muted-foreground hover:text-foreground">
            <LogOut className="size-3.5" /> Uitloggen
          </button>
        </div>
        <div className="ml-auto flex items-center md:hidden"><WorkTimerWidget compact /></div>
        <button onClick={signOut} aria-label="Uitloggen" className=" px-2 text-muted-foreground md:hidden">
          <LogOut className="size-4" />
        </button>
      </aside>
      <main className="mx-auto w-full max-w-7xl p-4 md:p-8">
        <WorkGate><Outlet /></WorkGate>
      </main>
    </div>
    </WorkTimerProvider>
  );
}
