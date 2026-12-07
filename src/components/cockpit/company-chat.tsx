import { Link, useNavigate } from "@tanstack/react-router";
import { useSuspenseQuery, useQueryClient } from "@tanstack/react-query";
import { useEffect, useRef, useState } from "react";
import type { ChatStatus, UIMessage } from "ai";
import { Plus, Trash2, Copy } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import {
  Conversation,
  ConversationContent,
  ConversationScrollButton,
} from "@/components/ai-elements/conversation";
import { Message, MessageContent, MessageResponse } from "@/components/ai-elements/message";
import {
  PromptInput,
  PromptInputTextarea,
  PromptInputFooter,
  PromptInputSubmit,
} from "@/components/ai-elements/prompt-input";
import { Shimmer } from "@/components/ai-elements/shimmer";
import { supabase } from "@/integrations/supabase/client";
import {
  CHAT_COMPANIES,
  chatEvent,
  chatUser,
  conversationQuery,
  threadsQuery,
  type ChatCompany,
} from "@/lib/company-chat";

export function CompanyChat({ company, threadId }: { company: ChatCompany; threadId?: string }) {
  const info = CHAT_COMPANIES[company];
  const { data: threads } = useSuspenseQuery(threadsQuery(company));
  const qc = useQueryClient();
  const navigate = useNavigate();
  const [pending, setPending] = useState(false);
  const [busy, setBusy] = useState(false);
  const go = (id: string) =>
    company === "mys"
      ? navigate({ to: "/mys/ai/$threadId", params: { threadId: id } })
      : navigate({ to: "/li/ai/$threadId", params: { threadId: id } });
  async function create() {
    setPending(true);
    try {
      const user = await chatUser();
      const { data, error } = await supabase
        .from("ai_threads")
        .insert({ company, user_id: user.id })
        .select()
        .single();
      if (error) throw error;
      await qc.invalidateQueries({ queryKey: ["ai-threads", company] });
      await go(data.id);
    } catch {
      toast.error("Gesprek maken is niet gelukt.");
    } finally {
      setPending(false);
    }
  }
  async function remove(id: string) {
    if (!window.confirm("Dit gesprek en alle berichten verwijderen?")) return;
    try {
      const user = await chatUser();
      const { error } = await supabase
        .from("ai_threads")
        .delete()
        .eq("id", id)
        .eq("user_id", user.id)
        .eq("company", company);
      if (error) throw error;
      qc.removeQueries({ queryKey: ["ai-conversation", company, id] });
      await qc.invalidateQueries({ queryKey: ["ai-threads", company] });
      if (id === threadId) await navigate({ to: company === "mys" ? "/mys/ai" : "/li/ai" });
    } catch {
      toast.error("Verwijderen is niet gelukt.");
    }
  }
  return (
    <div className="min-w-0">
      <header className="mb-5 flex flex-wrap items-center gap-3">
        <div
          className="grid size-11 shrink-0 place-items-center rounded-md border border-primary bg-accent font-mono text-xl font-semibold text-primary"
          aria-hidden="true"
        >
          {info.monogram}
          <span className="sr-only">{info.agent}</span>
        </div>
        <div>
          <div className="text-xs text-primary">{info.name}</div>
          <h1 className="text-2xl font-semibold">{info.agent}</h1>
        </div>
      </header>
      <div className="grid min-w-0 gap-5 lg:grid-cols-[210px_minmax(0,1fr)]">
        <section
          aria-label="Gesprekken"
          className="min-w-0 border-b border-border pb-4 lg:border-b-0 lg:border-r lg:pr-4"
        >
          <Button onClick={create} disabled={pending || busy} className="w-full">
            <Plus /> Nieuw gesprek
          </Button>
          <div className="mt-3 flex max-h-56 flex-col gap-1 overflow-y-auto lg:max-h-[65dvh]">
            {threads.map((t) => (
              <div
                key={t.id}
                className={`flex min-w-0 items-center rounded-md ${t.id === threadId ? "bg-accent" : ""}`}
              >
                <Button
                  asChild
                  variant="ghost"
                  className={`min-w-0 flex-1 justify-start px-2 ${busy ? "pointer-events-none" : ""}`}
                >
                  {company === "mys" ? (
                    <Link to="/mys/ai/$threadId" params={{ threadId: t.id }}>
                      <span className="truncate">{t.title}</span>
                    </Link>
                  ) : (
                    <Link to="/li/ai/$threadId" params={{ threadId: t.id }}>
                      <span className="truncate">{t.title}</span>
                    </Link>
                  )}
                </Button>
                <Button
                  variant="ghost"
                  size="icon"
                  className="size-8 shrink-0 text-muted-foreground"
                  title="Gesprek verwijderen"
                  aria-label={`Verwijder ${t.title}`}
                  disabled={busy}
                  onClick={() => remove(t.id)}
                >
                  <Trash2 />
                </Button>
              </div>
            ))}
          </div>
        </section>
        {threadId ? (
          <ChatWindow key={threadId} company={company} threadId={threadId} onBusy={setBusy} />
        ) : (
          <div className="flex min-h-80 flex-col items-center justify-center gap-5 text-center">
            <h2 className="text-xl font-medium">{info.greeting}</h2>
            <Button variant="outline" onClick={create} disabled={pending}>
              <Plus /> Nieuw gesprek
            </Button>
          </div>
        )}
      </div>
    </div>
  );
}

function ChatWindow({
  company,
  threadId,
  onBusy,
}: {
  company: ChatCompany;
  threadId: string;
  onBusy: (busy: boolean) => void;
}) {
  const { data } = useSuspenseQuery(conversationQuery(company, threadId));
  const qc = useQueryClient();
  const [messages, setMessages] = useState<UIMessage[]>(data.messages);
  const [status, setStatus] = useState<ChatStatus>("ready");
  const [input, setInput] = useState("");
  const [error, setError] = useState("");
  const textarea = useRef<HTMLTextAreaElement>(null);
  const abort = useRef<AbortController | null>(null);
  const busy = status === "submitted" || status === "streaming";
  useEffect(() => {
    textarea.current?.focus();
  }, [threadId]);
  useEffect(() => {
    onBusy(busy);
    return () => onBusy(false);
  }, [busy, onBusy]);
  async function submit({ text }: { text: string }) {
    if (!text.trim() || busy) return;
    setError("");
    setStatus("submitted");
    setInput("");
    const assistantId = crypto.randomUUID();
    setMessages((old) => [
      ...old,
      { id: crypto.randomUUID(), role: "user", parts: [{ type: "text", text }] },
    ]);
    textarea.current?.focus();
    const controller = new AbortController();
    abort.current = controller;
    let answer = "";
    let done = false;
    try {
      const { data: session } = await supabase.auth.getSession();
      if (!session.session) throw new Error("Log opnieuw in.");
      const response = await fetch("/api/company-chat", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${session.session.access_token}`,
        },
        body: JSON.stringify({ company, threadId, text }),
        signal: controller.signal,
      });
      if (!response.ok || !response.body)
        throw new Error(
          "De assistent is niet beschikbaar. Je bericht blijft zichtbaar; probeer later opnieuw.",
        );
      const reader = response.body.getReader();
      const decoder = new TextDecoder();
      let buffer = "";
      const processLine = (line: string) => {
        if (!line.trim()) return;
        const event = chatEvent.parse(JSON.parse(line));
        if (event.type === "error") throw new Error(event.message);
        if (event.type === "done") {
          done = true;
          return;
        }
        answer += event.text;
        setStatus("streaming");
        setMessages((old) => {
          const next: UIMessage = {
            id: assistantId,
            role: "assistant",
            parts: [{ type: "text", text: answer }],
          };
          return old.some((m) => m.id === assistantId)
            ? old.map((m) => (m.id === assistantId ? next : m))
            : [...old, next];
        });
      };
      while (true) {
        const chunk = await reader.read();
        if (chunk.done) break;
        buffer += decoder.decode(chunk.value, { stream: true });
        const lines = buffer.split("\n");
        buffer = lines.pop() ?? "";
        for (const line of lines) processLine(line);
      }
      buffer += decoder.decode();
      if (buffer) processLine(buffer);
      if (!done) throw new Error("Het antwoord is onderbroken. Je vraag blijft bewaard.");
      const refreshed = await qc.fetchQuery({
        ...conversationQuery(company, threadId),
        staleTime: 0,
      });
      setMessages(refreshed.messages);
      setStatus("ready");
    } catch (e) {
      if (controller.signal.aborted) {
        setStatus("ready");
      } else {
        setError(e instanceof Error ? e.message : "Er ging iets mis.");
        setStatus("error");
      }
    } finally {
      abort.current = null;
      await qc.invalidateQueries({ queryKey: ["ai-threads", company] });
      textarea.current?.focus();
    }
  }
  return (
    <section
      aria-label="AI-gesprek"
      className="flex h-[72dvh] min-h-96 min-w-0 flex-col lg:h-[75dvh]"
    >
      <div className="mb-2 truncate border-b border-border pb-3 text-sm font-medium">
        {data.thread.title}
      </div>
      <Conversation>
        <ConversationContent className="gap-6 px-0 py-4">
          {messages.length === 0 && (
            <h2 className="py-12 text-center text-xl font-medium">
              {CHAT_COMPANIES[company].greeting}
            </h2>
          )}
          {messages.map((message) => (
            <Message key={message.id} from={message.role} className="min-w-0">
              <MessageContent className="break-words group-[.is-user]:bg-primary group-[.is-user]:text-primary-foreground">
                {message.parts.map((part, index) =>
                  part.type === "text" ? (
                    <MessageResponse key={index}>{part.text}</MessageResponse>
                  ) : null,
                )}
              </MessageContent>
              {message.role === "assistant" && (
                <Button
                  variant="ghost"
                  size="icon"
                  className="size-7 text-muted-foreground"
                  title="Antwoord kopiëren"
                  aria-label="Antwoord kopiëren"
                  onClick={() => {
                    const text = message.parts
                      .flatMap((p) => (p.type === "text" ? [p.text] : []))
                      .join("\n");
                    void navigator.clipboard
                      .writeText(text)
                      .then(() => toast.success("Antwoord gekopieerd."))
                      .catch(() => toast.error("Kopiëren is niet gelukt."));
                  }}
                >
                  <Copy />
                </Button>
              )}
            </Message>
          ))}
          {status === "submitted" && <Shimmer className="text-sm">Even nadenken…</Shimmer>}
        </ConversationContent>
        <ConversationScrollButton aria-label="Naar laatste bericht" />
      </Conversation>
      {error && (
        <p role="alert" className="my-2 text-sm text-destructive">
          {error}
        </p>
      )}
      <PromptInput onSubmit={submit} className="mt-3">
        <PromptInputTextarea
          ref={textarea}
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder={CHAT_COMPANIES[company].placeholder}
          aria-label="Je bericht"
          maxLength={12000}
          className="min-h-20"
        />
        <PromptInputFooter className="justify-end">
          <PromptInputSubmit
            status={status}
            aria-label={busy ? "Stop antwoord" : "Verstuur bericht"}
            title={busy ? "Stop antwoord" : "Verstuur bericht"}
            disabled={!busy && !input.trim()}
            onStop={() => abort.current?.abort()}
          />
        </PromptInputFooter>
      </PromptInput>
    </section>
  );
}
