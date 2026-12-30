# Premium homepage share image and animated preview

## Direction
Create a matched still and animated share preview celebrating Astro Maids’ **February 1, 2027 Grand Opening**, consistent with your Facebook launch cover.

Use the existing star logo, Cowboys navy #041E42, blue #003594, silver #869397 and white. Pair crisp typography with a pristine upscale home interior. Keep generous clear space and make the launch date and offer readable at small preview sizes.

## Still image
Create a polished 1200 × 630 image with this hierarchy:
- Astro Maids and the star logo.
- North Dallas Home Cleaning.
- Grand Opening · February 1, 2027.
- First 100 clients: 15% off for life.
- astromaids.com.

Avoid tiny contact details, QR codes, prices, cartoon mascots, floral imagery and football imagery. Reuse suitable existing home imagery where possible; disclose any newly generated interior as illustrative rather than a client’s home.

## Animated version
Create a matching seamless 3–6 second loop. Keep all words readable throughout, with gentle interior movement and a restrained silver highlight around the star. No flashing, busy particles, additional captions, title cards or audio.

Apple Messages can play the animated preview. Facebook and other apps will use the still image; motion is not guaranteed across sharing platforms.

## Implementation order
1. Refine and inspect the still image at full size and thumbnail size.
2. Produce the matching animation using the dedicated animated-preview workflow and the approved artwork as its visual reference.
3. Inspect the first, middle and final frames and the loop transition; compress without sacrificing legibility.
4. Store both files as app assets and update only the homepage’s share-image and video tags.
5. Check the served homepage tags, image loading and video playback in the preview, and confirm app checks pass.

## Technical details
The homepage currently points its image tags to `https://astromaids.com/og-astro-maids-home.jpg` and has no video tags. Preserve its title, descriptions, canonical URL and `og:url`.

Use a new descriptive asset filename for the refreshed image to avoid reusing a cached image address. Add image dimensions and descriptive image alternative text. Add `og:video`, `og:video:secure_url`, `og:video:type`, `og:video:width` and `og:video:height` with absolute public asset URLs.

Video requirements: 1200 × 630, H.264, yuv420p, fast-start MP4, no audio track and under 1 MB. If motion export is unavailable, retain the finished still and do not add a broken video tag.

## Scope and delivery
Do not change the visible homepage, pricing, scheduling, integrations or legal documents. Do not upload anything to Facebook.

Deliver the still and animated preview for review. Publishing remains your action; the live homepage receives the new sharing assets after publishing. Verify what can be checked in the app, and clearly separate that from playback inside Apple Messages, which requires a real-device check. Existing shared links may keep cached previews.
