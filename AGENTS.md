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

- Keep group permissions in a separate group_roles table and enforce mutations in database RPCs so UI changes cannot bypass organizer or attendance rules.
- Share football domain helpers between interactive demo screens and tests; demo writes remain session-only while signed-in group writes persist through authorized RPCs.
- Use a shared application shell and distinct content routes for match, teams, ratings and rankings to preserve navigation and shareable page metadata.
- Keep football context and its hook in a non-component module, retaining only context identity in Vite HMR data, so provider updates cannot disconnect consumers; never retain user/workspace state globally.
- Snapshot goalkeeper category at confirmation and use the same Brazil UTC-3 calendar for display and monthly aggregation so later profile edits and UTC month boundaries cannot rewrite attendance or rankings.
- Reuse the shared BrandLogo component for the supplied crest and global semantic color tokens for its palette; this keeps all screens consistent without changing football rules.
- Finance (fees, charges, group funds) mutates only through admin/member-checked RPCs; card payments go through createCardCheckout + /api/public/payments/webhook so a gateway (Mercado Pago/Asaas) can be plugged in without UI changes.
- Challenge workflows use a typed local repository behind a root-scoped provider, isolated by account and group; this prototype must not mutate real matches, finance or group records until authorized database integration is added.
- Export football sharing cards through a shared client-only image renderer using BrandLogo and CSS tokens so all downloadable cards follow the current identity.
