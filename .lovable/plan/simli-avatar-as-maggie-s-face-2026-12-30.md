# Simli avatar as Maggie's face

## Goal
Make your existing Simli avatar the main way visitors talk with Astro Maids on the website. The avatar speaks with Maggie's current voice and knowledge, so prices, services, hours, the February 1, 2027 opening, the founding-member offer, booking, texts, emails and saved transcripts keep working as they do today.

## What visitors will see
- The chat button opens a panel led by the live avatar video instead of the still Maggie picture.
- "Talk to Maggie" starts a face-to-face conversation: the avatar lip-syncs to Maggie's voice, with live captions and the running transcript beside it.
- Typing stays available at all times. Typed chat works without the camera-style video and without a microphone.
- A clear End button, a mute button, and a short notice that the avatar is an AI assistant.
- If the avatar cannot load (slow connection, blocked video, daily limit reached), the conversation continues as today's voice or text chat with the still picture, with no error wall.
- Works in the small corner panel and the full-screen view, on phone and desktop.

## What you will be asked for when building
1. Your Simli API key, entered in a secure form (never pasted in chat).
2. The ID of the Simli avatar (face) to use, copied from your Simli dashboard.

## Build steps
1. Store the Simli key securely and save the avatar ID as a setting.
2. Add a server endpoint that hands the browser a short-lived Simli session pass. The key never reaches the browser. Sessions are capped in length and idle time, and guest starts are limited per day (same approach as the address lookup limit) so strangers cannot run up your Simli bill.
3. Add the avatar video to the chat panel and route Maggie's spoken audio through it so mouth and voice stay in sync.
4. Keep Maggie's knowledge source unchanged: the same live knowledge and pricing instructions are sent at the start of each conversation, including the rule to verify quotes with the quote tool.
5. Keep text chat, voice/text switching with context, live captions, and transcript saving.
6. Update the chat invitation and button wording to match the avatar; Maggie's name stays.
7. Check a real conversation in the preview: avatar appears, speaks, answers a pricing question with Fresh $122 / Bright $166 / Deep $280, switches to text and back, ends cleanly, and falls back gracefully when the avatar is unavailable.

## Not changing
Prices and pricing logic, booking and quote flows, Maggie's agent, voice and tools, phone/SMS/email/Messenger/Slack connections, outbound calls, admin screens, page structure, branding.

## Technical details
- Package: `simli-client` (browser); token minted server-side via `POST https://api.simli.ai/compose/token` with `x-simli-api-key`, in a TanStack server route under `src/routes/api/public/simli/session-token.ts`, guarded by a hashed-IP daily cap modeled on `maps-guard.server` (signed-in users uncapped), `maxSessionLength`/`maxIdleTime` set.
- Secrets: `SIMLI_API_KEY` via the secure secret form; face ID as a config constant (not secret) in `src/lib/agents.ts`.
- Audio path: Simli needs raw PCM16 16 kHz. Today's voice mode uses ElevenLabs WebRTC, which does not expose agent audio. Avatar mode will connect to agent `agent_0001kygbk76rfwxrf6bef7z6xf1t` over WebSocket, receive audio chunks, and forward them with `simliClient.sendAudioData()`; Simli plays voice and video together. First build step verifies the agent's output format is (or can be overridden to) `pcm_16000`; if the agent setting must change in ElevenLabs, that single setting is changed via its API and phone calls are re-checked, since they use a separate telephony format.
- Interruptions: on ElevenLabs `interruption` events call `simliClient.ClearBuffer()`.
- New `src/components/MaggieAvatar.tsx` (video + audio elements, connect/teardown) and a `useSimliAvatar` hook; `AstroChatWidget.tsx` gains an "avatar" mode alongside voice/text, reusing `buildAgentKnowledge()`, `sessionOverrides`, Scribe captions and transcript context hand-off. Lazy-loaded with the widget so page weight is unchanged until a visitor engages.
- Fallback: any Simli token/connect failure or 429 from the cap drops to existing WebRTC voice mode.
- Cleanup: stop Simli and ElevenLabs sessions on End, panel close, route change and tab hide.
- Tests: unit test for the guest cap decision; browser check of token endpoint, panel states and fallback. Real audio/video quality is confirmed by you in your own browser, since the sandbox may block call media.

## Costs to know
Each avatar conversation uses Simli minutes on your Simli account in addition to Maggie's existing voice usage. I have not checked Simli's current pricing or data-handling terms; see Simli's own documentation.
