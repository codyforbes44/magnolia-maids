# Update Grand Opening to February 1, 2027

## Summary
Update every reference to Astro Maids' Grand Opening date across the website, booking calendar, emails, Maggie's knowledge base, social captions, share graphics, and downloadable marketing materials from **December 1, 2026** to **February 1, 2027**, while keeping pricing, the 15% founding-member offer (first 100 clients), contact details, operational integrations, and protected legal documents unchanged.

## What will change

### 1. Booking rules and top countdown banner
- Move the official opening date to **February 1, 2027** (Monday), so the booking calendar and Maggie's booking tools will only allow appointments on or after February 1, 2027, with the updated opening-day message when an earlier date is selected.
- Restore and update the site-wide top Grand Opening countdown banner to display **Grand opening February 1, 2027** with the live countdown to opening morning.

### 2. Website pages and copy
- Update all Grand Opening badges and dates on the **Home** page (mobile pill, desktop eyebrow, founder-rate callout, and floating opening card) to **February 1, 2027** / **Feb 1, 2027**.
- Update the Grand Opening callout on the **About** page to **February 1, 2027**.

### 3. Customer emails and Maggie (AI concierge)
- Update the Grand Opening date in the **booking confirmation email** and **instant quote email** templates to **February 1, 2027**.
- Update Maggie's knowledge base, concierge prompt, and the public `llms.txt` summary to **February 1, 2027**.
- Update the pre-written **Instagram Publisher** captions in the Admin Facebook/Instagram tool to **February 1, 2027**.

### 4. Share graphics and downloadable marketing collateral
- Regenerate the website social preview images (`og-astro-maids-home.jpg`, `og-astro-maids.jpg`) and Instagram launch graphic (`astro-maids-instagram-post-dallas.jpg`) with **February 1, 2027** / **Feb 1, 2027**.
- Update the downloadable marketing materials in the Admin Document Library that display December 1, 2026:
  - Design philosophy document (`astro-maids-design-philosophy.md`)
  - Follow-up call form PDFs (applicant, booking, and lead forms)
  - Business card back and business card PDF
  - Facebook covers, Facebook posts, Maggie intro graphic, Welcome Desi post, and social share graphics (`1080x1080`, `1200x630`, `1600x900`)
  - Meta ads pack (`.zip`/`.pdf`), social templates pack (`.zip`/`.pdf`), and any flyers that include the December 1, 2026 date
- Leave the protected Ownership Proposal legal files (`.docx` and `.pdf`) completely untouched.

### 5. Project memory
- Update the saved brand memory so future updates use **February 1, 2027** as the Grand Opening date.

## What will not change
- No database changes are needed: a check of `business_settings`, `site_content`, `campaign_content`, `pricing_settings`, and email/SMS override tables confirmed none store December 1, 2026.
- Pricing calculations, founding-member 15% discount, services, Dallas service areas, phone number, hours, and seasonal "Holiday Ready" (November–December) copy remain unchanged.
- Existing integrations and operational settings remain unchanged.

## Technical details
- **Core scheduling source of truth**: Update `OPENING_DATE` from `"2026-12-01"` to `"2027-02-01"` and the rejection message in `src/lib/availability.ts`. Because `src/routes/booking.tsx`, `src/routes/api/public/agent/availability.ts`, `src/routes/api/public/agent/book.ts`, and `src/components/GrandOpeningBanner.tsx` all consume `OPENING_DATE` / `earliestDate` / `checkDate`, this updates scheduling enforcement everywhere at once.
- **Code files to update**:
  - `src/lib/availability.ts` (+ new unit tests in `src/lib/availability.test.ts`)
  - `src/components/GrandOpeningBanner.tsx`
  - `src/routes/index.tsx`
  - `src/routes/about.index.tsx`
  - `src/lib/email/templates.ts`
  - `src/lib/email/quote-request.ts`
  - `src/agents/knowledge.ts`
  - `src/agents/astro-concierge.prompt.md`
  - `src/components/admin/InstagramPublisher.tsx`
  - `public/llms.txt`
  - `public/docs/astro-maids-design-philosophy.md`
  - `/mnt/project/memory/brand.md`
- **Visual & PDF collateral updates**: Regenerate the affected image and PDF/ZIP files in `public/` and `public/docs/` with the exact same Cowboys navy/silver Astro Maids branding, substituting February 1, 2027 for December 1, 2026, while keeping `Astro-Maids-Ownership-Proposal-Desiree-Ramos.docx` and `.pdf` byte-identical.
- **Verification**:
  - Run `bunx vitest run` (including new opening-date tests in `src/lib/availability.test.ts` and existing `src/lib/pricing.test.ts`).
  - Verify zero remaining `December 1, 2026` / `Dec 1, 2026` / `2026-12-01` references in `src/`, `public/` text/PDFs, and OCR checks on updated collateral.
  - Verify the running preview in a headless browser: countdown banner visible on `/`, homepage and `/about` showing February 1, 2027, and `/booking` blocking dates before February 1, 2027.