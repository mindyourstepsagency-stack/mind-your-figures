import { createFileRoute } from "@tanstack/react-router";
import { CompanyChat } from "@/components/cockpit/company-chat";
import { threadsQuery, conversationQuery } from "@/lib/company-chat";
export const Route = createFileRoute("/_authenticated/mys_/ai_/$threadId")({
  head: () => ({
    meta: [
      { title: "Gesprek — MindYourSteps — Companies" },
      {
        name: "description",
        content: "Persoonlijke AI-adviseur voor klanten, klantplannen en sales.",
      },
      { property: "og:title", content: "Gesprek — MindYourSteps — Companies" },
      {
        property: "og:description",
        content: "Persoonlijke AI-adviseur voor klanten, klantplannen en sales.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  loader: ({ context, params }) =>
    Promise.all([
      context.queryClient.ensureQueryData(threadsQuery("mys")),
      context.queryClient.ensureQueryData(conversationQuery("mys", params.threadId)),
    ]),
  component: Page,
});
function Page() {
  const { threadId } = Route.useParams();
  return <CompanyChat key={threadId} company="mys" threadId={threadId} />;
}
