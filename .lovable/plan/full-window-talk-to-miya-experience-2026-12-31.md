# Full-window "Talk to Miya" experience

## Goal
Give every visitor, on phone, tablet and desktop, one direct way to meet Miya in a full window: her live face, her voice and typed chat, with a clear path to a quote or booking. No prices, rates, policies or assistant knowledge change.

## What exists today
- Miya opens from the round bubble in the corner of every page, as a small corner panel.
- A full-window view already exists inside that panel, but a visitor only reaches it by opening the bubble and then pressing the small expand icon.
- There is no page address for Miya, so she cannot be linked from Facebook posts, ads, emails or a QR code.
- "Talk to Miya" starts live video with voice; "Chat" starts typed chat. Guests get 8 live-video starts per day, then continue by voice.

## What will be built

### 1. A dedicated page: astromaids.com/talk
- Opens straight into the full-window Miya experience, with no corner panel and no bubble on top of it.
- First view: Miya's portrait filling the stage, a one-line promise ("Get your price in under a minute"), and two large buttons: **Talk to Miya** (live video and voice) and **Type instead**.
- Nothing starts on its own. The microphone and video begin only when the visitor presses Talk to Miya, so browsers allow the sound and the visitor is not surprised.
- A short line under the button says the microphone is used for the conversation and that Miya is an AI assistant.
- Its own title, description and share preview, so the link looks right when shared.

### 2. Layout for every device
```text
Phone (portrait)            Tablet / desktop
+----------------------+    +--------------------+----------------+
| Miya live video      |    |                    | conversation   |
| (top ~45% of screen) |    |  Miya live video   | transcript     |
+----------------------+    |  (fills the left)  |                |
| captions / transcript|    |                    +----------------+
+----------------------+    |  captions overlay  | quick replies  |
| quick replies        |    |                    | type box       |
| Voice | Text | End   |    +--------------------+----------------+
| type box             |
+----------------------+
```
- Phone landscape uses the side-by-side layout with a narrower transcript.
- The window uses the true visible screen height, so the type box stays above the phone keyboard and browser bars, and respects notches and the home indicator.
- All buttons are at least 44 px tall; controls stay reachable with one thumb.
- The mobile "Book a Cleaning" bar is hidden on this page so it does not cover the controls.

### 3. Faster path to a lead
- Quick-reply buttons before and during the conversation: "Get my price", "Airbnb turnovers", "Founding offer", "Book a visit". Each sends that question to Miya.
- A persistent "Book now" link and the phone number (214) 978-6445 in the window header, so a visitor can leave the conversation into booking at any point.
- When live video is unavailable (daily guest limit, slow connection, microphone refused), the page falls back to voice or typed chat with her portrait, with a plain one-line explanation. This behaviour already exists and is kept.

### 4. Direct entry points across the site
- The corner bubble and its invitation open Miya full-window on phones, and keep the corner panel on larger screens with a clearly labelled "Open full window" button.
- A "Talk to Miya" button is added to the homepage top section and the site menu, linking to /talk.
- Invitation wording stays "voice or type", as previously agreed.

### 5. Measuring results
- Record when a visitor opens /talk, starts video/voice, starts typed chat, and clicks through to booking, so we can see how many conversations turn into quote requests.
- /talk accepts tagged links (for example from the Facebook founding-offer post) so each source can be compared.

## What stays the same
- Miya's voice, knowledge, tools, face, portrait and pricing answers.
- Session limits: 10-minute video sessions, 2-minute idle cut-off, 8 guest video starts per day.
- All prices, rates and policy wording.

## Checks before it is called done
- /talk at phone (390x844 portrait and landscape), tablet (820x1180) and desktop (1280x800): no sideways scrolling, controls visible with the keyboard open, video starts and ends, typed chat answers a price question.
- Fallback path shows voice/typed chat when video is refused.
- Bubble opens full-window on a phone and the corner panel on desktop.
- Existing tests still pass.

## Technical details
- New route `src/routes/talk.tsx` with its own `head()`; renders the existing widget in a new `fullWindow` mode behind `<ClientOnly>` + lazy import (the voice SDK is browser-only and large).
- `AstroChatWidget.tsx`: extract the existing fullscreen branch into a page-capable layout; add `variant: "floating" | "page"`; in page mode skip the launcher, nudge, body scroll lock and Escape-to-close. Use `100dvh` and safe-area insets.
- `ChatLauncher.tsx`: hidden on `/talk`; opens expanded by default below the `md` breakpoint.
- `MobileBookBar.tsx`: add `/talk` to `HIDDEN_ON`.
- Quick replies call the existing `sendText` path (auto-starts a typed session when idle).
- Events through the project's existing visitor-event tracking; no new tables.
- No change to `avatar-access.ts`, the token route, `knowledge.ts` or pricing modules.

## Optional ideas (not included unless you ask)
- Make the homepage's main button "Talk to Miya" instead of the quote button.
- Raise the guest daily video limit above 8 if /talk is promoted in ads.
- A QR code and short link for print and Facebook that open /talk.
