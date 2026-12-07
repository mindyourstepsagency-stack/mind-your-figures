import { createFileRoute } from "@tanstack/react-router";
import { CompanyChat } from "@/components/cockpit/company-chat";
import { threadsQuery } from "@/lib/company-chat";
export const Route = createFileRoute("/_authenticated/mys_/ai")({
  head: () => ({
    meta: [
      { title: "AI-assistent — MindYourSteps — Companies" },
      {
        name: "description",
        content: "Persoonlijke AI-adviseur voor klanten, klantplannen en sales.",
      },
      { property: "og:title", content: "AI-assistent — MindYourSteps — Companies" },
      {
        property: "og:description",
        content: "Persoonlijke AI-adviseur voor klanten, klantplannen en sales.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  loader: ({ context }) => context.queryClient.ensureQueryData(threadsQuery("mys")),
  component: Page,
});
function Page() {
  return <CompanyChat company="mys" />;
}
