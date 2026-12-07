import { createFileRoute } from "@tanstack/react-router";
import { CompanyChat } from "@/components/cockpit/company-chat";
import { threadsQuery } from "@/lib/company-chat";
export const Route = createFileRoute("/_authenticated/li_/ai")({
  head: () => ({
    meta: [
      { title: "AI-assistent — Logic Investment — Companies" },
      {
        name: "description",
        content: "Persoonlijke AI-analist voor trades, risico en tradingdiscipline.",
      },
      { property: "og:title", content: "AI-assistent — Logic Investment — Companies" },
      {
        property: "og:description",
        content: "Persoonlijke AI-analist voor trades, risico en tradingdiscipline.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  loader: ({ context }) => context.queryClient.ensureQueryData(threadsQuery("li")),
  component: Page,
});
function Page() {
  return <CompanyChat company="li" />;
}
