import { Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { leadsQuery } from "@/lib/data";
import { STAGES } from "@/lib/finance";
import { STAGE_COLOR } from "@/lib/stages";

/** Sidebar counter per pipeline stage; click opens that stage's actions on the MindYourSteps page. */
export function PipelineRail() {
  const { data: leads = [] } = useQuery(leadsQuery);
  return (
    <div className="space-y-5">
      <ul className="space-y-0.5">
        {([["/mys/klantplan", "Leads & klantplan"], ["/mys/coldcalls", "Cold calls"], ["/mys/kennisbank", "Kennisbank"]] as const).map(([to, label]) => (
          <li key={to}><Link to={to} className="block rounded-md px-2 py-1.5 text-sm text-muted-foreground hover:bg-sidebar-accent hover:text-foreground" activeProps={{ className: "bg-sidebar-accent !text-foreground" }}>{label}</Link></li>
        ))}
      </ul>
      <div>
      <div className="mb-2 px-1 font-mono text-[10px] uppercase tracking-[0.18em] text-muted-foreground">Pipeline</div>
      <ul className="space-y-0.5">
        {STAGES.map((s) => {
          const list = leads.filter((l) => !l.archived_reason && l.stage === s);
          const todo = list.filter((l) => l.next_action.trim()).length;
          return (
            <li key={s}>
              <Link to="/mys" search={{ stage: s }} hash="acties"
                className="group flex items-center gap-2 rounded-md px-2 py-1.5 text-sm text-muted-foreground transition-colors hover:bg-sidebar-accent hover:text-foreground">
                <span className="size-2 shrink-0 rounded-full" style={{ background: STAGE_COLOR[s] }} />
                <span className="min-w-0 flex-1 truncate">{s}</span>
                {todo > 0 && <span className="font-mono text-[10px] text-alg" title="open acties">{todo}●</span>}
                <span className="min-w-6 rounded-md bg-background/60 px-1.5 text-center font-mono text-xs font-semibold text-foreground">{list.length}</span>
              </Link>
            </li>
          );
        })}
      </ul>
      </div>
    </div>
  );
}
