import { useState } from "react";
import { ArchiveRestore, Search } from "lucide-react";
import { toast } from "sonner";
import { ARCHIVE_REASONS, restoreCall } from "@/lib/coldcalls";
import { useUpdate, type Lead } from "@/lib/data";
import { Button } from "@/components/ui/button";
import { fieldCls } from "./ui";

export function CallArchive({ leads, onRestore }: { leads: Lead[]; onRestore: (id: string) => void }) {
  const [search, setSearch] = useState("");
  const [reason, setReason] = useState("");
  const update = useUpdate("leads");
  const list = leads.filter((l) => l.archived_reason && (!reason || l.archived_reason === reason) && `${l.business} ${l.contact ?? ""} ${l.email ?? ""}`.toLowerCase().includes(search.toLowerCase()));
  return <div className="mt-4">
    <div className="mb-4 flex flex-wrap gap-3">
      <label className="relative min-w-0 flex-1"><Search className="absolute left-3 top-3 size-4 text-muted-foreground" /><input aria-label="Zoek in belarchief" className={`${fieldCls} pl-9`} placeholder="Zoek bedrijf of contact" value={search} onChange={(e) => setSearch(e.target.value)} /></label>
      <select aria-label="Filter archiefreden" className={`${fieldCls} sm:w-48`} value={reason} onChange={(e) => setReason(e.target.value)}><option value="">Alle redenen</option>{ARCHIVE_REASONS.map((r) => <option key={r}>{r}</option>)}</select>
    </div>
    {list.length === 0 && <p className="py-8 text-center text-sm text-muted-foreground">Geen gearchiveerde contacten gevonden.</p>}
    <ul className="divide-y divide-border">{list.map((l) => <li key={l.id} className="flex flex-wrap items-center gap-3 py-4">
      <div className="min-w-0 flex-1"><p className="break-words font-medium">{l.business}</p><p className="break-words text-xs text-muted-foreground">{[l.contact, l.archived_reason, l.archived_at ? new Date(l.archived_at).toLocaleDateString("nl-BE") : null].filter(Boolean).join(" · ")}</p>
        <label className="mt-2 block text-xs text-muted-foreground">Opnieuw contacteren op<input type="date" aria-label={`Hercontactdatum voor ${l.business}`} className={`${fieldCls} sm:w-48`} value={l.next_action_date ?? ""} onChange={(e) => update.mutate({ id: l.id, patch: { next_action_date: e.target.value || null } })} /></label>
      </div>
      <Button size="sm" variant="secondary" disabled={update.isPending} onClick={() => update.mutate({ id: l.id, patch: restoreCall(new Date().toISOString()) }, { onSuccess: () => { toast.success(`${l.business} staat weer in de bellijst.`); onRestore(l.id); } })}><ArchiveRestore className="size-4" /> Opnieuw bellen</Button>
    </li>)}</ul>
  </div>;
}