import { queryOptions } from "@tanstack/react-query";
import type { UIMessage } from "ai";
import { supabase } from "@/integrations/supabase/client";
import { readParts, type ChatCompany } from "@/lib/chat-rules";
export * from "@/lib/chat-rules";

export async function chatUser() {
  const { data, error } = await supabase.auth.getUser();
  if (error || !data.user) throw new Error("Log opnieuw in.");
  return data.user;
}
export const threadsQuery = (company: ChatCompany) =>
  queryOptions({
    queryKey: ["ai-threads", company],
    queryFn: async () => {
      const user = await chatUser();
      const { data, error } = await supabase
        .from("ai_threads")
        .select("*")
        .eq("user_id", user.id)
        .eq("company", company)
        .order("created_at", { ascending: false });
      if (error) throw error;
      return data;
    },
  });
export const conversationQuery = (company: ChatCompany, threadId: string) =>
  queryOptions({
    queryKey: ["ai-conversation", company, threadId],
    queryFn: async () => {
      const user = await chatUser();
      const { data: thread, error: threadError } = await supabase
        .from("ai_threads")
        .select("*")
        .eq("id", threadId)
        .eq("company", company)
        .eq("user_id", user.id)
        .single();
      if (threadError || !thread) throw new Error("Dit gesprek is niet beschikbaar.");
      const { data, error } = await supabase
        .from("ai_messages")
        .select("*")
        .eq("thread_id", threadId)
        .eq("user_id", user.id)
        .order("created_at")
        .order("id");
      if (error) throw error;
      const messages: UIMessage[] = data.map((row) => ({
        id: row.id,
        role: row.role === "assistant" ? "assistant" : "user",
        parts: readParts(row.parts),
      }));
      return { thread, messages };
    },
  });
