# Maggie live avatar: best-in-class video and lip-sync

## What I found

- Maggie's live Simli avatar is already connected through your face ID, using her existing voice, knowledge and quote tools.
- When it was tried in the preview at 03:17 UTC, Simli issued a session for your avatar and the video connection opened.
- Two seconds later the chat logged an error: a volume change was sent to Maggie's voice while no conversation was active. The log does not say which of the two volume changes it was. If it was the one that silences Maggie's direct voice, her voice plays twice (once directly, once from the avatar) and the lips look out of sync.
- Your avatar is a Trinity-2 face, Simli's current generation. It supports a chosen picture size and shape, camera framing and custom backgrounds, none of which the chat uses yet.
- Today the video is a short strip at the top of the chat panel, cropped from a square picture.
- I still have not seen the avatar speak: my test browser cannot show live video.

## What you'll get

1. **Reliable lip-sync**
   - Confirm the cause of the logged error first, then fix it so Maggie's voice only ever comes from the avatar while video is on.
   - Maggie's voice is handed to the avatar in small, evenly sized pieces so her mouth starts moving sooner and stays level with the sound.
   - When a visitor talks over her, she stops speaking and her lips stop at the same moment.
   - On-screen captions appear when the avatar actually says the words, not before.

2. **Faster start**
   - The avatar and Maggie's voice connect at the same time rather than one after the other.
   - While connecting, visitors see Maggie's portrait with a "Connecting…" state, which fades into the live video on the first frame.

3. **The avatar as the main stage**
   - Chat panel: a large, properly framed video of Maggie at the top, with the conversation underneath.
   - Fullscreen: Maggie fills her side of the screen in sharp, correctly shaped video rather than a stretched crop.
   - A clear status under her face: Listening, Thinking or Speaking, driven by what the avatar is really doing.
   - Captions over the video, with a button to turn them off.

4. **Graceful behaviour when things go wrong**
   - If video drops mid-conversation, Maggie keeps talking by voice and a "Bring video back" button appears.
   - A gentle heads-up one minute before the 10-minute video limit, then the conversation continues by voice.
   - Phones on weak connections fall back to voice without an error message.

5. **Checks**
   - Automated checks for the new timing and fallback rules.
   - A preview run confirming the panel, statuses, fallback and no errors.
   - Because my test browser cannot play live video, I will ask you to confirm the lips and voice line up before publishing.

## Not changing

Maggie's knowledge, voice, quote and booking tools, typed chat, prices, daily visitor limit (8), session limits (10 minutes, 2 minutes of silence), phone, SMS, email, Messenger, branding and page structure.

## Optional ideas

- A branded Astro Maids background behind Maggie (needs an image uploaded to your Simli account).
- A separate button to mute the visitor's microphone.
- A slow camera push-in when Maggie starts speaking.

## Technical details

- `src/components/AstroChatWidget.tsx`: move the direct-voice silence from "right after `startSession`" to the conversation's connect callback, guard both volume calls on `status === "connected"`; start `avatar.start()` and `conversation.startSession` together and buffer early `onAudio` chunks until the avatar reports `start`; if the avatar fails, restore volume instead of reconnecting.
- `src/hooks/use-simli-avatar.ts`: re-chunk incoming PCM16 16 kHz into fixed frames (about 100 ms / 3,200 bytes) before `sendAudioData`; subscribe to Simli `speaking`, `silent`, `error`, `startup_error` and `video_info`; expose `speaking`, `videoSize` and a `restart()`; `ClearBuffer()` plus dropping the local queue on interruption.
- `src/routes/api/public/simli/session-token.ts`: add Trinity-2 options `streaming_width`/`streaming_height` (square for the panel) and `handleSilence: true`; return Simli's `warnings` to the server log only.
- `src/components/MaggieAvatar.tsx`: poster-to-video crossfade, aspect ratio from `video_info`, caption overlay, status chip.
- New pure helper `src/lib/avatar-audio.ts` (frame chunking, caption release timing) with a test file beside `avatar-access.test.ts`.
- No database, secret or ElevenLabs agent changes.
