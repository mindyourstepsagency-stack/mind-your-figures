import { createFileRoute } from "@tanstack/react-router";
import content from "@/lib/mys-content.json";
import { searchKb } from "@/lib/klantplan";
import { PageHead, fieldCls } from "@/components/cockpit/ui";

export const Route = createFileRoute("/_authenticated/mys_/kennisbank")({
  validateSearch: (s: Record<string, unknown>): { q?: string; cat?: string } => ({
    ...(typeof s["q"] === "string" && s["q"] ? { q: s["q"] } : {}),
    ...(typeof s["cat"] === "string" && s["cat"] ? { cat: s["cat"] } : {}),
  }),
  head: () => ({ meta: [
    { title: "Kennisbank — MindYourSteps" }, { name: "description", content: "Doorzoekbare uitleg en antwoorden op klantvragen." },
    { property: "og:title", content: "Kennisbank — MindYourSteps" }, { property: "og:description", content: "Doorzoekbare uitleg en antwoorden op klantvragen." },
    { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary" },
  ] }),
  component: Kennisbank,
});

const CATS = [...new Set(content.kb.map((k) => k.cat))];

function Kennisbank() {
  const { q = "", cat } = Route.useSearch();
  const navigate = Route.useNavigate();
  const set = (p: { q?: string; cat?: string | undefined }) => void navigate({ search: (prev) => {
    const n = { ...prev, ...p }; return { ...(n.q ? { q: n.q } : {}), ...(n.cat ? { cat: n.cat } : {}) }; }, replace: true });
  const hits = searchKb(content.kb, q).filter((k) => !cat || k.cat === cat);
  return (
    <>
      <PageHead kicker="MindYourSteps" title="Kennisbank" sub="Zoek op een woord of een hele vraag van de klant, bijvoorbeeld: wat kost het, privacy, whatsapp." />
      <input autoFocus aria-label="Zoek in de kennisbank" placeholder="Zoeken…" className={`${fieldCls} h-12 text-base`} value={q} onChange={(e) => set({ q: e.target.value })} />
      <div className="mt-3 flex flex-wrap gap-1.5">
        {[undefined, ...CATS].map((c) => (
          <button key={c ?? "all"} onClick={() => set({ cat: c })} className={`rounded-full border px-3 py-1 text-xs ${cat === c ? "border-ring bg-accent text-foreground" : "border-border text-muted-foreground hover:text-foreground"}`}>
            {c ?? "Alles"} · {searchKb(content.kb, q).filter((k) => !c || k.cat === c).length}</button>))}
      </div>
      <div className="mt-4 grid gap-3 md:grid-cols-2">
        {hits.length === 0 && <p className="text-sm text-muted-foreground">Niets gevonden in de kennisbank.</p>}
        {hits.map((k) => (
          <article key={k.title} className="panel p-4">
            <div className="font-mono text-[10px] uppercase tracking-[0.18em] text-primary">{k.cat}</div>
            <h2 className="mt-1 font-semibold">{k.title}</h2>
            <div className="mt-2 text-sm leading-relaxed text-muted-foreground [&_b]:text-foreground" dangerouslySetInnerHTML={{ __html: k.text }} />
          </article>))}
      </div>
    </>
  );
}
