import { createFileRoute } from "@tanstack/react-router";
import { CompanyChat } from "@/components/cockpit/company-chat";
import { threadsQuery, conversationQuery } from "@/lib/company-chat";
export const Route = createFileRoute("/_authenticated/li_/ai_/$threadId")({
  head: () => ({
    meta: [
      { title: "Gesprek — Logic Investment — Companies" },
      {
        name: "description",
        content: "Persoonlijke AI-analist voor trades, risico en tradingdiscipline.",
      },
      { property: "og:title", content: "Gesprek — Logic Investment — Companies" },
      {
        property: "og:description",
        content: "Persoonlijke AI-analist voor trades, risico en tradingdiscipline.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  loader: ({ context, params }) =>
    Promise.all([
      context.queryClient.ensureQueryData(threadsQuery("li")),
      context.queryClient.ensureQueryData(conversationQuery("li", params.threadId)),
    ]),
  component: Page,
});
function Page() {
  const { threadId } = Route.useParams();
  return <CompanyChat key={threadId} company="li" threadId={threadId} />;
}
