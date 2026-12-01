import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useState, type FormEvent } from "react";
import { supabase } from "@/integrations/supabase/client";
import { lovable } from "@/integrations/lovable/index";
import { Button } from "@/components/ui/button";
import { fieldCls } from "@/components/cockpit/ui";

export const Route = createFileRoute("/auth")({
  head: () => ({
    meta: [
      { title: "Inloggen — Hoofdcontroller" },
      { name: "description", content: "Log in op je Hoofdcontroller-cockpit." },
      { property: "og:title", content: "Inloggen — Hoofdcontroller" },
      { property: "og:description", content: "Log in op je Hoofdcontroller-cockpit." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: AuthPage,
});

const G = (
  <svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24"><path fill="#4285F4" d="M23.49 12.27c0-.79-.07-1.54-.19-2.27H12v4.51h6.47c-.29 1.48-1.14 2.73-2.4 3.58v3h3.86c2.26-2.09 3.56-5.17 3.56-8.82z"/><path fill="#34A853" d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.86-3c-1.08.72-2.45 1.16-4.07 1.16-3.13 0-5.78-2.11-6.73-4.96H1.29v3.09C3.26 21.3 7.31 24 12 24z"/><path fill="#FBBC05" d="M5.27 14.29c-.25-.72-.38-1.49-.38-2.29s.14-1.57.38-2.29V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.98-3.09z"/><path fill="#EA4335" d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.98 3.09c.95-2.85 3.6-4.96 6.73-4.96z"/></svg>
);

function AuthPage() {
  const navigate = useNavigate();
  const [mode, setMode] = useState<"in" | "up">("in");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [msg, setMsg] = useState("");
  const [busy, setBusy] = useState(false);

  async function submit(e: FormEvent) {
    e.preventDefault();
    setBusy(true); setMsg("");
    if (mode === "in") {
      const { error } = await supabase.auth.signInWithPassword({ email, password });
      setBusy(false);
      if (error) return setMsg("Inloggen mislukt. Controleer je e-mail en wachtwoord.");
      void navigate({ to: "/overzicht" });
    } else {
      const { error } = await supabase.auth.signUp({ email, password, options: { emailRedirectTo: window.location.origin + "/overzicht" } });
      setBusy(false);
      setMsg(error ? "Account aanmaken mislukt: " + error.message : "Check je e-mail en klik op de bevestigingslink.");
    }
  }
  async function google() {
    const r = await lovable.auth.signInWithOAuth("google", { redirect_uri: window.location.origin });
    if (r.error) return setMsg("Inloggen met Google mislukt.");
    if (r.redirected) return;
    void navigate({ to: "/overzicht" });
  }

  return (
    <div className="cockpit-bg grid min-h-screen place-items-center p-4">
      <div className="panel w-full max-w-sm p-8">
        <div className="font-mono text-[11px] uppercase tracking-[0.25em] text-primary">Cockpit</div>
        <h1 className="mt-1 text-2xl font-semibold">Hoofdcontroller</h1>
        <p className="mt-1 text-sm text-muted-foreground">{mode === "in" ? "Log in om je cijfers te zien." : "Maak je account aan."}</p>
        <form onSubmit={submit} className="mt-6 space-y-3">
          <label className="block text-xs text-muted-foreground">E-mail<input type="email" required className={fieldCls} value={email} onChange={(e) => setEmail(e.target.value)} /></label>
          <label className="block text-xs text-muted-foreground">Wachtwoord<input type="password" required minLength={6} className={fieldCls} value={password} onChange={(e) => setPassword(e.target.value)} /></label>
          <Button type="submit" disabled={busy} className="w-full">{mode === "in" ? "Inloggen" : "Account aanmaken"}</Button>
        </form>
        <Button type="button" onClick={google} className="mt-3 w-full gap-[10px] border border-[#747775] bg-[#FFFFFF] text-[#1F1F1F] hover:bg-[#F2F2F2]">{G}Continue with Google</Button>
        {msg && <p className="mt-3 text-sm text-muted-foreground">{msg}</p>}
        <button type="button" onClick={() => { setMode(mode === "in" ? "up" : "in"); setMsg(""); }} className="mt-4 text-sm text-primary hover:underline">
          {mode === "in" ? "Nog geen account? Aanmaken" : "Al een account? Inloggen"}
        </button>
      </div>
    </div>
  );
}
