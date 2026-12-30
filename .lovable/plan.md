# Three public-page fixes

## 1. Homepage promises
- In `src/routes/index.tsx`, render the existing six `promises` once instead of mapping over `[...promises, ...promises]`.
- Replace the duplicated marquee presentation with a responsive six-card grid, removing marquee-only movement and edge fades as needed so every promise remains visible exactly once.
- Preserve all six promise titles, descriptions, icons and their order.

## 2. About communities statistic
- In `src/routes/about.index.tsx`, make “Communities served” display `12+` directly rather than relying on the count-up animation that initially renders `0+`.
- Remove only the now-unused counter setup from that stats strip; leave the other three statistics and all other About content unchanged.

## 3. Airbnb Turnover prices
- In `src/routes/airbnb-turnover.tsx`, set the four rate-card lines exactly to:
  - `Studio · from $139`
  - `1 BR / 1 BA · from $149`
  - `2 BR / 2 BA · from $209`
  - `3 BR / 2 BA · from $219`
- Set the starting-price presentation to `Turnover pricing starts at $139` in the existing hero/rate area, without adding a competing starting-price message.
- Change the page description’s `from $149` to `from $139` and its service structured-data `price` from `119` to `139`.

## Technical scope
- Do not change `src/lib/pricing.ts`, `src/lib/public-pricing.ts`, the global service catalog, quote or booking calculations, add-on prices, FAQs, other routes, integrations or any other copy and prices.
- No database or schema changes are needed.

## Verification
- Check the homepage at desktop and mobile sizes: the “What every Dallas home gets” section contains each of the six promises exactly once and all remain readable.
- Check the About page at initial render and after scrolling: “Communities served” shows `12+`, never `0+`.
- Check the Airbnb Turnover page: the four exact rates increase with home size and the starting-price line says `$139`.
- Inspect the Airbnb page’s metadata and JSON-LD: the description uses `$139`, the offer price is `139`, and the stray `119` is gone.
- Review the diff to confirm no other prices or content changed, run the existing test suite, and review the build checks.
