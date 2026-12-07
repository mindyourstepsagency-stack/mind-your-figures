<!-- LOVABLE:BEGIN -->
> [!IMPORTANT]
> This project is connected to [Lovable](https://lovable.dev). Avoid rewriting
> published git history — force pushing, or rebasing/amending/squashing commits
> that are already pushed — as it rewrites history on Lovable's side and the
> user will likely lose their project history.
>
> Commits you push to the connected branch sync back to Lovable and show up in
> the editor, so keep the branch in a working state.

## What Lovable manages

Rules outside this block are the project's own. Change the pieces below in
Lovable, not by hand. With the [Lovable MCP](https://mcp.lovable.dev)
connected, `send_message` asks Lovable to do it; otherwise ask the user to
use the editor.

- **Database.** Do not add or edit `supabase/migrations/` or `drizzle/`.
  Ask Lovable to change the schema.
- **Generated files.** Do not edit a file whose header says it is automatically
  generated.
- **AI gateway.** Keep model calls on Lovable's gateway, and keep
  `LOVABLE_API_KEY` out of browser code.
- **Connectors.** Lovable provides native connectors. `list_connectors` shows
  which are enabled; `add_connector` only returns the dashboard link. When a
  connector is enabled, calls go through the connector gateway and need
  `LOVABLE_API_KEY`. When Lovable does not provide one, users can bring their
  own key and store it in Secrets.
- **Secrets.** Lovable manages them. Do not put secret values in the repo.
<!-- LOVABLE:END -->

## Hoofdcontroller rules
- Data lives in Lovable Cloud tables bookings, leads, trades, each owned by user_id with RLS; never localStorage. Why: numbers must persist and sync across devices.
- Live sync via `useLiveSync` in src/lib/data.ts (postgres_changes → invalidate query). Why: one place for realtime subscriptions.
- Money/trade maths lives in src/lib/finance.ts with tests in src/test/finance.test.ts. Why: keeps rules testable.
- Cockpit pages sit under src/routes/_authenticated/ (ssr:false gate). Why: session is client-side.
- Work timer: rules in src/lib/timer.ts (tested in src/test/timer.test.ts), state in WorkTimerProvider; sessions saved to table work_sessions; WorkGate locks cockpit pages while the timer is off. Why: worked time must be trusted and synced.
- Pipeline stage colours live in src/lib/stages.ts; MYS stage selection is the `stage` URL search param (sidebar PipelineRail links to it). Why: shareable, one source.
- MYS sub-pages live at src/routes/_authenticated/mys_.*.tsx (/mys/...) so the sidebar rail stays; static Kennisbank/script content in src/lib/mys-content.json, rules in src/lib/klantplan.ts (tested). Why: content ported from the old dashboard, logic testable.
- Call archives use nullable fields on leads and the shared coldcalls helpers; exclude archived rows from active pipeline surfaces. Why: contacts remain recoverable with existing owner RLS.
- Calendar booking uses an authenticated server function, verifies the session email matches the connected primary calendar owner, checks availability, and uses a deterministic Google event ID with sendUpdates=all. Why: prevent shared-calendar abuse and duplicate invitations on retries.
- Lead creation lives on the client-plan page; persist the editable input and full generated snapshot in leads.client_plan in the same write, using lead-plan helpers. Why: every newly logged lead keeps its matching proposal without overwriting notes or call state.
- Company AI uses dedicated company/thread URLs, owner-scoped Cloud history and an authenticated streaming route; pure rules stay separate from browser data helpers. Why: full history and company data cannot bleed between users or companies.
- Compose company chat with AI Elements and adapt native Gateway events to UIMessage text parts; persist completed replies only. Why: consistent markdown, composer behavior and reliable conversation restoration.
