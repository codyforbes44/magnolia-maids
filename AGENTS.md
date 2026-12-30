<!-- LOVABLE:BEGIN -->
> [!IMPORTANT]
> This project is connected to [Lovable](https://lovable.dev). Avoid rewriting
> published git history — force pushing, or rebasing/amending/squashing commits
> that are already pushed — as it rewrites history on Lovable's side and the
> user will likely lose their project history.
>
> Commits you push to the connected branch sync back to Lovable and show up in
> the editor, so keep the branch in a working state.
<!-- LOVABLE:END -->

- Keep operational domains, mail destinations, social handles and integration identifiers separate from displayed branding; a display-only rebrand must not redirect existing integrations.
- Apply palette changes through semantic CSS and email brand tokens so existing page structures inherit the new identity without pricing or workflow changes.

- All estimate surfaces and new plan checkout amounts use quoteVisit and its lineItems from the shared pricing module; this keeps discount order and rounding consistent.
- Public headline offers use the presentation-only public-pricing helper derived from quoteVisit; preserve undiscounted bases for itemized arithmetic and disclose the offer's home size and frequency.
- Google Places and geocoding server functions allow signed-in users freely and guests up to a hashed-IP daily cap (maps-guard.server); this keeps public address entry usable without an unbounded billable proxy.
- Asset renames must update all import/download references and preserve stored legal document bytes.
- Miya's live avatar (Simli) is only a face: the ElevenLabs agent stays the single source of voice, knowledge and tools, its audio is forwarded to the avatar, and any avatar failure falls back to plain voice; session tokens are minted server-side behind a guest daily cap (avatar-guard.server).

- Keep legacy assistant download URLs in the /docs/$ redirect map when replacing artwork with asset pointers, so saved links continue to work.
- Customer policy wording (cancellation, eco, response time) lives in src/lib/policies.ts and is imported wherever it is quoted; this keeps one version across pages, emails and the assistant.
- Live Simli video is gated by LIVE_AVATAR_ENABLED in avatar-access.ts (widget and token route); flip it rather than removing avatar code.
