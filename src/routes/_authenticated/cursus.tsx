import { createFileRoute } from "@tanstack/react-router";
import { Download } from "lucide-react";
import course from "@/assets/Tradingcursus.pptx.asset.json";
import { PageHead, Panel } from "@/components/cockpit/ui";

export const Route = createFileRoute("/_authenticated/cursus")({
  head: () => ({ meta: [{ title: "Tradingcursus — Hoofdcontroller" }, { name: "description", content: "De tradingcursus van Logic Investment downloaden." }, { property: "og:title", content: "Tradingcursus — Hoofdcontroller" }, { property: "og:description", content: "De tradingcursus van Logic Investment downloaden." }, { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary" }] }),
  component: Cursus,
});

function Cursus() {
  return (
    <>
      <PageHead kicker="Logic Investment" title="Tradingcursus" sub="De volledige cursus: introductie, 10 modules en een afsluiter (13 slides)." />
      <Panel>
        <p className="text-sm text-muted-foreground">Download de cursus als PowerPoint-bestand.</p>
        <a href={course.url} download="Tradingcursus.pptx"
          className="mt-4 inline-flex items-center gap-2 rounded-md bg-primary px-4 py-2 text-sm font-medium text-primary-foreground hover:bg-primary/90">
          <Download className="size-4" /> Cursus downloaden
        </a>
      </Panel>
    </>
  );
}
