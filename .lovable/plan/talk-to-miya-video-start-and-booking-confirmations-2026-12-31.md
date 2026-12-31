# Talk to Miya video start and booking confirmations

No prices or rates change. Miya's face, voice, knowledge and session limits stay as they are.

## 1. Talk to Miya: make the live video session start reliably

### What I tested just now
- Live site (astromaids.com), guest, corner chat: Talk to Miya started live video.
- Preview, full-window page (/talk): live video started.
- Preview, corner chat: one run did **not** get video. The connection to the video service dropped while opening, an error went unhandled, and Miya carried on by voice only with no explanation.
- With no usable microphone, Miya posts "I need microphone access…" and switches to typed chat.

I could not reproduce "four clicks, nothing at all". I can't confirm its cause from here. The code shows the one path that produces exactly that: the button asks the browser for the microphone first and shows nothing until the browser answers. If the browser's permission bubble is hidden, suppressed, or never answered, the button looks dead and every further click just queues another silent request.

### Fix (applied inside the full-window build, shared by the corner chat)
1. **Instant feedback.** The first click switches the button to "Connecting…" at once and ignores repeat clicks.
2. **Face first.** Start Miya's video connection immediately on the click, in parallel with the microphone request, so her face appears even while the browser is still asking about the microphone.
3. **Microphone wait.** If the browser has not answered after about 6 seconds, show a plain line: "Allow the microphone in your browser's address bar to talk with Miya — or type instead", with a Try again button. If it is refused, say so and continue in typed chat (as today).
4. **Retry the video connection once** when it drops while opening, and catch the error that is currently unhandled.
5. **Say what happened.** If video still cannot start, show "Live video isn't available right now — we're continuing by voice" with the existing Try video again button, instead of failing silently.
6. **Release the test microphone stream** after the permission check so the browser's recording indicator matches the real conversation.
7. In-app browsers that have no microphone support (for example links opened inside Facebook) get the same clear message and typed chat.

### Checks
- Corner chat and /talk, phone and desktop sizes: one click shows "Connecting…", then live video, repeated 5 times each.
- Simulated dropped video connection: one automatic retry, then the voice-only notice.
- Simulated unanswered and refused microphone: guidance line appears; typed chat works.
- Same checks against the live site after publishing.

### One thing I need from you
Where the four clicks happened (live site, the preview inside Lovable, or the new /talk page; phone or computer, and which browser). The fix covers every path I found, but this tells me which one to verify first.

## 2. Booking confirmations from Miya

### What exists today
- When Miya books, the booking is saved and a reference exists, but she is only told to say: "You're on the schedule for {date}, {window}. I emailed the confirmation… the office will confirm within one business hour." No reference, no price, no reminder.
- The confirmation email already shows a "Reference #" line (a long code) and has an Estimate row, but Miya's bookings do not pass the price, so that row reads "We'll confirm on the call". Website bookings also leave it empty.

### Changes
1. **Reference number.** A short, readable reference derived from the saved booking (format `AM-XXXXXXXX`), used in Miya's message, the customer email, the team email and the calendar entry. No database change.
2. **Miya's confirmation message** always contains:
   - the booking reference,
   - the price of the booked clean (the founding-member total from the shared price calculation, with the service, home size and frequency),
   - next steps: confirmation email sent to their address, a reminder closer to the date, and a person confirms the exact arrival window within one business hour (Mon–Fri 8–5 CST).
   Miya's instructions are updated to read these back exactly and never invent a reference or price. If the email could not be sent, she says so instead of claiming it was.
3. **Confirmation email.** Show the short reference near the top as well as in the footer line, fill the price row for Miya's bookings and for website bookings, and add the reminder step to "What happens next".
4. **Tests** for the reference format and for the confirmation message containing reference, price and the three next steps.

### Checks
- A test booking through Miya's typed chat in the preview (using a test address of mine, removed afterwards): her message shows reference, price and next steps; the email shows the same reference and price.
- Website booking email shows reference and price.

## Still open from earlier
- Google Ads: the account connection card was interrupted and the daily budget question closed unanswered. I'll reopen both after these fixes; the brief uses $20 a day until you choose.

## Technical details
- `AstroChatWidget.tsx` `startVoice`: set a `starting` state before any await; kick off `avatar.start({ buffer: true })` before `getUserMedia`; race `getUserMedia` against a 6 s notice timer (keep awaiting); stop probe tracks; guard `navigator.mediaDevices` being undefined.
- `use-simli-avatar.ts` `start`: one retry on connect failure; attach a rejection handler to the client's socket promise so "Websocket Failed" is not an unhandled page error; return a reason for the notice.
- `src/lib/booking-reference.ts` (new, pure): `bookingReference(id)`; unit tested.
- `api/public/agent/book.ts`: return `reference`, `price`, `next_steps` and a full `say`; pass `estimate` and reference into `bookingConfirmationCustomer`; report `email_sent`.
- `bookings.functions.ts`: pass the `quoteVisit` total as `estimate` instead of `null`.
- `email/templates.ts` + `layout.ts`: reference near the top, reminder step.
- `agents/knowledge.ts` and `astro-concierge.prompt.md`: booking read-back rule.
- `roadmap.md`: add both fixes and the pending ads steps.
