import { createFileRoute, Link } from "@tanstack/react-router";
import { Button } from "@/components/ui/button";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "Hoofdcontroller — cockpit voor MindYourSteps & Logic Investment" },
      { name: "description", content: "Eén cockpit voor al je bedrijven: live cijfers, grafieken en veilige cloud-opslag." },
      { property: "og:title", content: "Hoofdcontroller" },
      { property: "og:description", content: "Eén cockpit voor al je bedrijven." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Index,
});

function Index() {
  return (
    <div className="cockpit-bg grid min-h-screen place-items-center p-6">
      <div className="max-w-2xl text-center">
        <div className="font-mono text-xs uppercase tracking-[0.3em] text-primary">Hoofdcontroller</div>
        <h1 className="mt-4 text-5xl font-semibold tracking-tight md:text-6xl">Al je bedrijven in één cockpit.</h1>
        <p className="mt-4 text-lg text-muted-foreground">
          MindYourSteps en Logic Investment naast elkaar — live cijfers, interactieve grafieken en veilig bewaard in de cloud.
        </p>
        <div className="mt-8 flex justify-center gap-3">
          <Button asChild size="lg"><Link to="/overzicht">Open cockpit</Link></Button>
          <Button asChild size="lg" variant="outline"><Link to="/auth">Inloggen</Link></Button>
        </div>
      </div>
    </div>
  );
}
