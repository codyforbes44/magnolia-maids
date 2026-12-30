# Miya identity update

## Goal
Rename the Astro Maids assistant from Maggie to Miya and use the attached portrait throughout the assistant experience. Keep the existing live Simli face temporarily, as requested, until Miya’s new avatar is ready.

## Changes

1. **Update the assistant’s name everywhere people see it.**
   Change chat invitations, buttons, headings, accessibility labels, transcripts, booking follow-up choices, FAQs, admin labels, notification text, email signatures, follow-up messages, and assistant introductions to Miya. Update the assistant persona and social-copy source material too.

2. **Replace static assistant pictures with the attached image.**
   Use the supplied portrait for the chat launcher, chat header, fullscreen view, and connecting/fallback video poster. Create appropriately sized versions with face-centered crops for small round portraits. Update the shared image defaults and ensure old admin image overrides do not restore Maggie’s picture. Keep the image-management screen usable for future Miya artwork.
   Inspect downloadable assistant artwork for embedded Maggie names or portraits and replace those assistant-specific elements where applicable; preserve legal document contents.

3. **Make spoken and written introductions consistent.**
   Update the app’s assistant prompts, greetings, knowledge material, and future outbound-message templates to identify as Miya. Inspect the connected ElevenLabs agents’ current greetings and prompts before updating their identity; preserve voices, tools, agent IDs, pricing knowledge, and booking behavior. Confirm the connected agents no longer introduce themselves as Maggie.

4. **Keep live video working during the transition.**
   Retain the existing Simli face ID and current lip-sync behavior. Show Miya’s supplied portrait before video starts and wherever a static picture is needed. Do not claim the temporary live face is the new Miya avatar. The final live-face switch waits for the new face ID from Cody.

5. **Check the result.**
   Search for remaining Maggie references and distinguish visible identity text from compatibility identifiers and historical records. Check chat, fullscreen, connecting state, and portrait crops on desktop and phone sizes. Exercise live video with the retained face, captions, mute, End, and voice fallback. Run the existing automated checks and resolve any new build errors. Report any connected-agent or protected-admin checks that could not be completed.

## Preserve

- Astro Maids branding, services, prices, offers, and workflows.
- Existing phone numbers, email destinations, social connections, and service credentials.
- Existing agent IDs, Simli face ID, voice configuration, and session limits.
- Historical conversations, previously sent emails, and stored legal documents; do not rewrite past activity as if Miya originally handled it.

## Technical details

- Store the supplied image and resized variants as Lovable Assets and reference their generated asset pointers.
- Update the shared image source used by both chat entry points and the avatar poster; account for existing override keys in `business_settings` rather than changing defaults alone.
- Preserve operational storage keys, sender values, event names, Slack command identifiers, and existing URLs where changing them would break integrations or historical lookups. Their visible labels become Miya.
- Rename purely internal assistant modules only where useful and update every import; do not perform a blind global replacement of operational identifiers.
- Use the existing knowledge-sync path after verifying how it updates connected agents; preserve unrelated prompt settings and tools.

## Pending item

Miya’s final Simli face ID is still being built. The name and portrait update can proceed without it; replacing the temporary live face requires that ID later.
