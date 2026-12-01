import { useEffect } from "react";
import { queryOptions, useMutation, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import type { Database } from "@/integrations/supabase/types";

type T = Database["public"]["Tables"];
export type Booking = T["bookings"]["Row"];
export type Lead = T["leads"]["Row"];
export type Trade = T["trades"]["Row"];
type Table = "bookings" | "leads" | "trades";

export const bookingsQuery = queryOptions({
  queryKey: ["bookings"],
  queryFn: async () => {
    const { data, error } = await supabase.from("bookings").select("*").order("booked_on", { ascending: false });
    if (error) throw error;
    return data;
  },
});
export const leadsQuery = queryOptions({
  queryKey: ["leads"],
  queryFn: async () => {
    const { data, error } = await supabase.from("leads").select("*").order("created_at", { ascending: false });
    if (error) throw error;
    return data;
  },
});
export const tradesQuery = queryOptions({
  queryKey: ["trades"],
  queryFn: async () => {
    const { data, error } = await supabase.from("trades").select("*").order("traded_on", { ascending: false });
    if (error) throw error;
    return data;
  },
});

/** Live sync: any change on these tables (from any device) refetches. RLS limits events to own rows. */
export function useLiveSync(tables: Table[]) {
  const qc = useQueryClient();
  const key = tables.join(",");
  useEffect(() => {
    const ch = supabase.channel(`sync-${key}-${Math.random().toString(36).slice(2)}`);
    const timers: Record<string, ReturnType<typeof setTimeout>> = {};
    for (const t of tables) {
      ch.on("postgres_changes", { event: "*", schema: "public", table: t }, () => {
        clearTimeout(timers[t]);
        timers[t] = setTimeout(() => qc.invalidateQueries({ queryKey: [t] }), 250);
      });
    }
    ch.subscribe();
    return () => {
      void supabase.removeChannel(ch);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key, qc]);
}

export function useInsert<K extends Table>(table: K) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (row: T[K]["Insert"]) => {
      const { error } = await supabase.from(table).insert(row as never);
      if (error) throw error;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: [table] }),
    onError: () => toast.error("Opslaan is niet gelukt. Probeer het opnieuw."),
  });
}
export function useUpdate<K extends Table>(table: K) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({ id, patch }: { id: string; patch: T[K]["Update"] }) => {
      const { error } = await supabase.from(table as "leads").update(patch as never).eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: [table] }),
    onError: () => toast.error("Bijwerken is niet gelukt."),
  });
}
export function useDelete(table: Table) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from(table).delete().eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: [table] }),
    onError: () => toast.error("Verwijderen is niet gelukt."),
  });
}
