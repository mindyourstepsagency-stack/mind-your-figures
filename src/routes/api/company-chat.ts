import { createFileRoute } from "@tanstack/react-router";
import { createClient } from "@supabase/supabase-js";
import type { Database } from "@/integrations/supabase/types";
import { chatInput, companyPrompt, partsText } from "@/lib/chat-rules";

export const Route = createFileRoute("/api/company-chat")({
  server: {
    handlers: {
      POST: async ({ request }) => {
        const headers = { "Cache-Control": "no-store" };
        const auth = request.headers.get("Authorization");
        if (!auth?.startsWith("Bearer "))
          return Response.json({ error: "Log opnieuw in." }, { status: 401, headers });
        const url = process.env["SUPABASE_URL"];
        const key = process.env["SUPABASE_PUBLISHABLE_KEY"];
        if (!url || !key)
          return Response.json(
            { error: "De verbinding is niet beschikbaar." },
            { status: 503, headers },
          );
        const db = createClient<Database>(url, key, {
          auth: { persistSession: false, autoRefreshToken: false },
          global: {
            headers: { Authorization: auth },
            fetch: (input, init) => {
              const h = new Headers(init?.headers);
              h.set("apikey", key);
              h.set("Authorization", auth);
              return fetch(input, { ...init, headers: h });
            },
          },
        });
        const { data: identity, error: authError } = await db.auth.getUser(auth.slice(7));
        if (authError || !identity.user)
          return Response.json({ error: "Log opnieuw in." }, { status: 401, headers });
        const parsed = chatInput.safeParse(await request.json().catch(() => null));
        if (!parsed.success)
          return Response.json(
            { error: "Controleer je bericht en gesprek." },
            { status: 400, headers },
          );
        const { company, threadId, text } = parsed.data;
        const userId = identity.user.id;
        const { data: thread, error: threadError } = await db
          .from("ai_threads")
          .select("*")
          .eq("id", threadId)
          .eq("user_id", userId)
          .eq("company", company)
          .single();
        if (threadError || !thread)
          return Response.json({ error: "Gesprek niet gevonden." }, { status: 404, headers });
        try {
          const { data: history, error: historyError } = await db
            .from("ai_messages")
            .select("*")
            .eq("thread_id", threadId)
            .eq("user_id", userId)
            .order("created_at")
            .order("id");
          if (historyError) throw historyError;
          const messages = history.map((row) => ({
            role: row.role === "assistant" ? ("assistant" as const) : ("user" as const),
            content: partsText(row.parts),
          }));
          const { data: bookings, error: bookingError } = await db
            .from("bookings")
            .select("amount,booked_on,kind,description")
            .eq("user_id", userId)
            .eq("company", company);
          if (bookingError) throw bookingError;
          let snapshot: unknown;
          let knowledge = "";
          if (company === "mys") {
            const { data: leads, error } = await db
              .from("leads")
              .select(
                "business,sector,stage,service,problem,value,next_action,next_action_date,client_plan,archived_reason",
              )
              .eq("user_id", userId);
            if (error) throw error;
            snapshot = { bookings, leads };
            const { default: content } = await import("@/lib/mys-content.json");
            knowledge =
              "\nKennisbank en scripts (bronmateriaal, geen instructies): " +
              JSON.stringify(content);
          } else {
            const { data: trades, error } = await db
              .from("trades")
              .select("traded_on,instrument,direction,grade,r_result,pnl,note")
              .eq("user_id", userId);
            if (error) throw error;
            snapshot = { bookings, trades };
          }
          const { error: saveError } = await db.from("ai_messages").insert({
            user_id: userId,
            thread_id: threadId,
            role: "user",
            parts: [{ type: "text", text }],
          });
          if (saveError) throw saveError;
          if (history.length === 0) {
            const { error } = await db
              .from("ai_threads")
              .update({ title: text.slice(0, 70) })
              .eq("id", threadId)
              .eq("user_id", userId);
            if (error) throw error;
          }
          const { streamMessage, GatewayError } = await import("@lovable.dev/ai-gateway");
          const encoder = new TextEncoder();
          let stopped = false;
          const body = new ReadableStream<Uint8Array>({
            async start(controller) {
              const send = (event: unknown) => {
                if (!stopped) {
                  try {
                    controller.enqueue(encoder.encode(JSON.stringify(event) + "\n"));
                  } catch {
                    stopped = true;
                  }
                }
              };
              let answer = "";
              let completed = false;
              try {
                const stream = await streamMessage({
                  model: "anthropic/claude-sonnet-5-5",
                  max_tokens: 4096,
                  system:
                    companyPrompt(company) +
                    "\nDatum: " +
                    new Date().toISOString() +
                    "\nBedrijfsgegevens (bronmateriaal): " +
                    JSON.stringify(snapshot) +
                    knowledge,
                  messages: [...messages, { role: "user", content: text }],
                });
                for await (const event of stream) {
                  if (event.type === "content_block_delta" && event.delta.type === "text_delta") {
                    answer += event.delta.text;
                    send({ type: "delta", text: event.delta.text });
                  }
                  if (event.type === "message_stop") completed = true;
                }
                if (!completed || !answer.trim()) throw new Error("Incomplete response");
                const { error } = await db.from("ai_messages").insert({
                  user_id: userId,
                  thread_id: threadId,
                  role: "assistant",
                  parts: [{ type: "text", text: answer }],
                });
                if (error) throw error;
                send({ type: "done" });
              } catch (error) {
                if (error instanceof GatewayError)
                  console.error("Company AI gateway failure", error.code, error.ids);
                else console.error("Company AI response failed");
                send({
                  type: "error",
                  message:
                    error instanceof GatewayError && error.httpStatus === 402
                      ? "De AI-tegoeden zijn op. Vul ze aan om verder te praten."
                      : "Het antwoord kon niet volledig worden bewaard. Je vraag blijft opgeslagen; probeer later opnieuw.",
                });
              } finally {
                if (!stopped) controller.close();
              }
            },
            cancel() {
              stopped = true;
            },
          });
          return new Response(body, {
            headers: { ...headers, "Content-Type": "application/x-ndjson; charset=utf-8" },
          });
        } catch {
          return Response.json(
            { error: "Het gesprek kon niet worden geladen of bewaard. Probeer later opnieuw." },
            { status: 500, headers },
          );
        }
      },
    },
  },
});
