import { createFileRoute, Link, Outlet, redirect, useNavigate } from "@tanstack/react-router";
import { useQueryClient } from "@tanstack/react-query";
import { Gauge, LineChart, LogOut, Sparkles } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { LiveDot } from "@/components/cockpit/ui";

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
] as const;

function Layout() {
  const { user } = Route.useRouteContext();
  const qc = useQueryClient();
  const navigate = useNavigate();
  async function signOut() {
    await qc.cancelQueries();
    qc.clear();
    await supabase.auth.signOut();
    void navigate({ to: "/auth", replace: true });
  }
  return (
    <div className="cockpit-bg min-h-screen md:grid md:grid-cols-[240px_minmax(0,1fr)]">
      <aside className="sticky top-0 z-10 flex gap-1 border-b border-sidebar-border bg-sidebar/90 p-3 backdrop-blur md:h-screen md:flex-col md:border-b-0 md:border-r md:p-4">
        <div className="mb-6 hidden px-2 md:block">
          <div className="font-mono text-[11px] uppercase tracking-[0.25em] text-muted-foreground">Cockpit</div>
          <div className="text-lg font-semibold">Hoofdcontroller</div>
        </div>
        {NAV.map((n) => (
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
        <div className="ml-auto mt-auto hidden space-y-3 px-2 md:ml-0 md:block">
          <LiveDot />
          <div className="truncate text-xs text-muted-foreground">{user.email}</div>
          <button onClick={signOut} className="flex items-center gap-2 text-xs text-muted-foreground hover:text-foreground">
            <LogOut className="size-3.5" /> Uitloggen
          </button>
        </div>
        <button onClick={signOut} aria-label="Uitloggen" className="ml-auto px-2 text-muted-foreground md:hidden">
          <LogOut className="size-4" />
        </button>
      </aside>
      <main className="mx-auto w-full max-w-7xl p-4 md:p-8">
        <Outlet />
      </main>
    </div>
  );
}
