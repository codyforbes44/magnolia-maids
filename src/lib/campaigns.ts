import { headlinePrice, HEADLINE_TERMS } from "./public-pricing";
import type { CampaignKey } from "./campaign-lead-schema";
import { CANCELLATION_POLICY } from "./policies";
import { getServiceRate, priceHostWeekend, quoteVisit, HOST_WEEKEND_DISCOUNT } from "./pricing";

const STANDARD = headlinePrice("Standard Clean");
const BRIGHT = headlinePrice("Bright Clean");
const DEEP = headlinePrice("Deep Clean");
const TURNOVER = getServiceRate("Airbnb Turnover").base;
const POST = getServiceRate("Post-Party").base;
const PRE = getServiceRate("Pre-Event Prep").base;
const BUNDLE = priceHostWeekend({ bedrooms: 3, bathrooms: 2 });
/** Each Host Weekend visit priced for the same 3 bed / 2 bath example home. */
const PRE_3BR = quoteVisit({ service: "Pre-Event Prep", frequency: "One-time", bedrooms: 3, bathrooms: 2, founder: false }).total;
const POST_3BR = quoteVisit({ service: "Post-Party", frequency: "One-time", bedrooms: 3, bathrooms: 2, founder: false }).total;
const BUNDLE_PCT = Math.round(HOST_WEEKEND_DISCOUNT * 100);

export const REFERRAL_CREDIT = 25;

export type CampaignContent = {
  key: CampaignKey;
  path: string;
  label: string;
  /** Short offer line reused in emails and the form panel. */
  offer: string;
  eyebrow: string;
  season: string;
  headline: string;
  headlineAccent: string;
  sub: string;
  heroAlt: string;
  primaryCta: string;
  proof: string[];
  /** Three-up value blocks. */
  points: { title: string; desc: string }[];
  /** Offer card contents. */
  offerCard: { title: string; lines: { label: string; value: string }[]; note: string };
  steps: { title: string; desc: string }[];
  faqs: { q: string; a: string }[];
  formHeading: string;
  formSub: string;
  /** Extra field shown for this campaign only. */
  extraField: "referral" | "date" | null;
  seo: { title: string; description: string; keywords: string };
};

export const CAMPAIGNS: Record<CampaignKey, CampaignContent> = {
  "summer-on-the-lake": {
    key: "summer-on-the-lake",
    path: "/dallas-home-cleaning",
    label: "Dallas Home Cleaning",
    offer: `Recurring Dallas home cleaning from $${STANDARD}, with up to 20% off weekly plans.`,
    eyebrow: "DALLAS HOME CLEANING · NORTH DALLAS & PARK CITIES",
    season: "Year-round, Mon–Fri",
    headline: "Dallas home cleaning,",
    headlineAccent: "done the way you'd do it — if you had the time.",
    sub: `Flat-rate house cleaning for North Dallas, Preston Hollow, Highland Park and University Park. The same vetted team each visit, eco-safe products included by default, and a 24-hour Astro Guarantee. Fresh cleans from $${STANDARD}.`,
    heroAlt: "Sunlit, freshly cleaned Dallas living room with navy and silver accents",
    primaryCta: "Get my quote",
    proof: ["Insured & vetted cleaners", "Highland Park · Preston Hollow · North Dallas", "24-hour Astro Guarantee"],
    points: [
      {
        title: "Recurring home cleaning",
        desc: `Weekly, every-other-week or monthly visits. A Fresh starts at $${STANDARD} for a 2 bed / 2 bath — weekly saves 20%, biweekly 15%.`,
      },
      {
        title: "Detail and deep cleans",
        desc: `Bright Clean at $${BRIGHT} adds baseboards, doors and interior windows. A Deep Clean at $${DEEP} is the top-to-bottom reset most homes start with.`,
      },
      {
        title: "Hosting and move days",
        desc: `Pre-Event Prep $${PRE_3BR} and Post-Event Clean $${POST_3BR}, booked together for ${BUNDLE_PCT}% off — $${BUNDLE.total} for a 3 bed / 2 bath. Move-in/out and rental turnovers too.`,
      },
    ],
    offerCard: {
      title: "Dallas flat rates",
      lines: [
        { label: "Fresh", value: `from $${STANDARD}` },
        { label: "Bright Clean", value: `from $${BRIGHT}` },
        { label: "Deep Clean", value: `from $${DEEP}` },
      ],
      note: HEADLINE_TERMS,
    },
    steps: [
      { title: "Get your quote", desc: "Tell us your home size and the clean you want — you see a flat price before anything is booked." },
      { title: "Pick your visit", desc: "Choose a weekday arrival window that fits your schedule, Monday through Friday." },
      { title: "Come home to clean", desc: "The same team each visit, and a 24-hour guarantee if anything was missed." },
    ],
    faqs: [
      { q: "Which Dallas neighborhoods do you clean?", a: "Highland Park, University Park, Preston Hollow, Bluffview, Turtle Creek, Prestonwood and Far North Dallas, plus Plano, Frisco, Allen, McKinney, Addison, Richardson and Southlake. Lake Highlands is added on request when routes allow." },
      { q: "How much does home cleaning cost in Dallas?", a: `A Fresh starts at $${STANDARD} for a 2 bed / 2 bath home under 1,200 sq ft. Recurring plans save 15–20%, and larger homes are priced by size on your quote.` },
      { q: "Do I need to be home?", a: "No. Many clients leave a code or key. We confirm entry details before the first visit." },
      { q: "Is there a contract?", a: `No contract. ${CANCELLATION_POLICY}` },
    ],
    formHeading: "Get your Dallas cleaning quote",
    formSub: "Tell us about your home and preferred day. We reply with a flat rate within one business hour.",
    extraField: "date",
    seo: {
      title: "Dallas Home Cleaning — North Dallas & Park Cities | Astro Maids",
      description: `Flat-rate Dallas home cleaning for North Dallas, Preston Hollow and the Park Cities. Fresh cleans from $${STANDARD}, recurring savings, and a 24-hour guarantee.`,
      keywords: "Dallas home cleaning, house cleaning Dallas TX, North Dallas home cleaning, Highland Park house cleaners, Preston Hollow maid service",
    },
  },


  "referral-week": {
    key: "referral-week",
    path: "/referral-week",
    label: "Referral Week",
    offer: `$${REFERRAL_CREDIT} credit for you and $${REFERRAL_CREDIT} off their first clean.`,
    eyebrow: "LIMITED CAMPAIGN · DALLAS, TX",
    season: "First round: Spring 2027, for founding clients",
    headline: "Good homes",
    headlineAccent: "talk to each other.",
    sub: `First round: Spring 2027, for founding clients. Dallas runs on word of mouth. Send a neighbor our way during Referral Week and you get $${REFERRAL_CREDIT} toward your next clean — they get $${REFERRAL_CREDIT} off their first. No cap on how many neighbors you send.`,
    heroAlt: "Two neighboring white southern homes at dusk with warm lit porches and mature trees",
    primaryCta: "Send a referral",
    proof: [`$${REFERRAL_CREDIT} for you`, `$${REFERRAL_CREDIT} for them`, "No limit on referrals"],
    points: [
      { title: "You get a credit", desc: `$${REFERRAL_CREDIT} comes off your next scheduled clean automatically once their first visit is complete. Nothing to print, clip, or remember.` },
      { title: "They get a welcome", desc: `Your neighbor receives $${REFERRAL_CREDIT} off their first clean. Their exact home size, service and applicable discounts are shown in the quote.` },
      { title: "Refer as many as you like", desc: "Five neighbors, five credits. Book a full block on your street and the whole neighborhood gets the same day of the week." },
    ],
    offerCard: {
      title: "The offer",
      lines: [
        { label: "Your credit", value: `$${REFERRAL_CREDIT}` },
        { label: "Their first clean", value: `$${REFERRAL_CREDIT} off` },
        { label: "Referral limit", value: "None" },
      ],
      note: "Credits post after their first completed visit and never expire while you're on the schedule.",
    },
    steps: [
      { title: "Send their details", desc: "Fill in the form with your neighbor's name, email and phone, and confirm they're happy to hear from us. That's the whole entry." },
      { title: "We reach out kindly", desc: "One friendly message mentioning you sent us. No pressure, no calls after hours, no list they can't leave." },
      { title: "Both credits post", desc: `Once their first clean is finished, $${REFERRAL_CREDIT} lands on your next invoice and theirs is already discounted.` },
    ],
    faqs: [
      { q: "How many neighbors can I refer?", a: "As many as you'd like. Each completed first clean earns a separate $25 credit on your account." },
      { q: "When does the credit apply?", a: "After your neighbor's first clean is completed. It comes off your next scheduled visit automatically — no code to enter." },
      { q: "Do I have to be a current client?", a: "No. If you refer someone before your own first clean, we hold the credit and apply it to your first visit instead." },
      { q: "Can businesses refer?", a: "Yes. Realtors, property managers, and short-term rental hosts earn the same credit per referred household." },
      { q: "How long does Referral Week run?", a: "One week at a time. The first round is Spring 2027, for founding clients — we will announce the exact dates to clients by email." },
    ],
    formHeading: "Send a neighbor our way",
    formSub: "First round: Spring 2027, for founding clients. Give us your neighbor's name, email and phone and how to reach you. We handle the introduction and post both credits once their first clean is done.",
    extraField: "referral",
    seo: {
      title: "Referral Week — $25 for You, $25 for Them | Astro Maids Dallas, TX",
      description: `Refer a neighbor during Astro Maids Referral Week and earn a $${REFERRAL_CREDIT} credit while they get $${REFERRAL_CREDIT} off their first clean in Dallas, TX. No limit on referrals.`,
      keywords: "house cleaning referral Dallas TX, cleaning service discount North Dallas, refer a friend maid service Texas, Astro Maids referral",
    },
  },

  "holiday-ready": {
    key: "holiday-ready",
    path: "/holiday-ready",
    label: "Holiday Ready",
    offer: `Holiday 2027 (Nov 1 – Dec 20, 2027): pre-holiday Deep Clean from $${DEEP}, post-event reset from $${POST}, ${BUNDLE_PCT}% off when bundled.`,
    eyebrow: "HOLIDAY 2027 · NOV 1 – DEC 20, 2027 · JOIN THE LIST",
    season: "Nov 1 – Dec 20, 2027",
    headline: "Guests at six.",
    headlineAccent: "Ready by four.",
    sub: `We open February 1, 2027, so our first holiday season is Nov 1 – Dec 20, 2027. Join the list now to reserve ahead. Two cleans make the holidays: the deep one before family walks in, and the reset the morning after they leave. Deep Clean from $${DEEP}, post-event reset from $${POST}, and ${BUNDLE_PCT}% off when you book both.`,
    heroAlt: "Holiday dinner table set with brass candlesticks and silver table accents in an elegant green dining room",
    primaryCta: "Join the 2027 holiday list",
    proof: ["Thanksgiving & Christmas 2027 dates", "Reserve ahead — no charge to join", "24-Hour Astro Guarantee"],
    points: [
      { title: "The pre-holiday Deep Clean", desc: `Baseboards, blinds, inside the oven and fridge, guest room and guest bath, and every surface family will actually touch. From $${DEEP} for a 2 bed / 2 bath.` },
      { title: "The morning-after reset", desc: `Dishes and glassware, kitchen, every bath, floors, trash out, spot treatment on carpet and upholstery, then deodorize. From $${POST}, same or next day.` },
      { title: "Book both and save", desc: `The Host Weekend bundle takes ${BUNDLE_PCT}% off both visits — about $${BUNDLE.total} for a 3 bed / 2 bath instead of $${BUNDLE.raw}.` },
    ],
    offerCard: {
      title: "Holiday 2027 rates",
      lines: [
        { label: "Pre-holiday Deep Clean", value: `from $${DEEP}` },
        { label: "Post-event reset", value: `from $${POST}` },
        { label: "Both, booked together", value: `${BUNDLE_PCT}% off` },
      ],
      note: "For Nov 1 – Dec 20, 2027. December dates go first, so list members get first pick when the holiday calendar opens.",
    },
    steps: [
      { title: "Tell us the dinner date", desc: "We work backward from when guests arrive and schedule the deep clean a day or two ahead so nothing has time to get dusty." },
      { title: "We prep the house", desc: "Guest room, guest bath, kitchen, and dining get the most attention — the rooms your family will actually live in." },
      { title: "We reset the morning after", desc: "You wake up to coffee instead of dishes. Same or next-day slots across Highland Park, University Park, Preston Hollow, Plano, Frisco, Allen, McKinney, Addison, Richardson, and Southlake." },
    ],
    faqs: [
      { q: "How far ahead should I book?", a: "Join the list now for the 2027 season (Nov 1 – Dec 20, 2027). We open February 1, 2027 and cannot take 2026 holiday bookings. List members get first pick of Thanksgiving and Christmas-week dates." },
      { q: "Can you clean on the holiday itself?", a: "We reserve holidays for our crew's families. We clean the day before and the day after, which is where it matters most anyway." },
      { q: "What if the mess is worse than expected?", a: "Very heavy events can price up to about 15% above the flat rate. We tell you before we start — never after." },
      { q: "Do you decorate or undecorate?", a: "We don't hang or take down decor, but we clean carefully around it and dust it in place during a deep clean." },
      { q: "What if I'm not happy with something?", a: "The 24-Hour Astro Guarantee: flag anything within a day and we re-clean it free." },
    ],
    formHeading: "Join the 2027 holiday list",
    formSub: "Tell us when guests arrive in the 2027 season (Nov 1 – Dec 20, 2027). We'll reply within one business hour and hold your place on the list.",
    extraField: "date",
    seo: {
      title: "Holiday Ready 2027 — Reserve Ahead in Dallas, TX | Astro Maids",
      description: `Join the list for the 2027 holiday season (Nov 1 – Dec 20, 2027). Pre-holiday Deep Clean from $${DEEP} and post-event resets from $${POST} in Dallas, TX. Book both and save ${BUNDLE_PCT}%.`,
      keywords: "holiday cleaning Dallas TX, Thanksgiving cleaning service North Dallas, Christmas deep clean Texas, after party cleaning Dallas, pre holiday house cleaning",
    },
  },
  "nextdoor-neighbors": {
    key: "nextdoor-neighbors",
    path: "/nextdoor",
    label: "Nextdoor Neighbors",
    offer: `Neighbor rate for Dallas: Fresh from $${STANDARD}, first-clean savings for recurring plans.`,
    eyebrow: "FOR NEXTDOOR NEIGHBORS · DALLAS, TX",
    season: "Year-round",
    headline: "Your neighbors already know us.",
    headlineAccent: "Now let us know your house.",
    sub: `We live and clean here — Highland Park, University Park, Preston Hollow, Plano, Frisco, Allen, McKinney, Addison, Richardson, and Southlake. Flat rates you can see before you book, an insured local crew, and a Fresh from $${STANDARD}.`,
    heroAlt: "Tree-lined Dallas, Texas street of Southern homes with deep porches and mature landscaping at golden hour",
    primaryCta: "Get my neighbor quote",
    proof: ["Locally owned in Dallas", "Insured & background-checked", "Flat rates, no surprise fees"],
    points: [
      {
        title: "A flat price before we knock",
        desc: `Bedrooms, bathrooms, and what you want done — that's the price. Fresh from $${STANDARD}, Deep Clean from $${DEEP}, Bright Clean from $${BRIGHT}. No hourly meter running while we work.`,
      },
      {
        title: "The same crew every visit",
        desc: "Recurring clients keep the same team, so nobody has to be told twice where the dog's crate goes or which floors hate water. Weekly saves 20%, biweekly 15%, monthly 10%.",
      },
      {
        title: "Neighbors we actually serve",
        desc: "Highland Park, University Park, Preston Hollow, Plano, Frisco, Allen, McKinney, Addison, Richardson, and Southlake. If you can get there from Main Street in half an hour, we clean it.",
      },
    ],
    offerCard: {
      title: "Neighbor rates",
      lines: [
        { label: "Fresh", value: `from $${STANDARD}` },
        { label: "Deep Clean", value: `from $${DEEP}` },
        { label: "Recurring plans", value: "save 10–20%" },
      ],
      note: HEADLINE_TERMS,
    },
    steps: [
      { title: "Tell us about the house", desc: "Bedrooms, bathrooms, pets, and anything that needs extra attention. It takes under a minute." },
      { title: "See the price", desc: "A flat quote comes back the same day — no walkthrough required and no obligation to book." },
      { title: "Pick your day", desc: "Choose a one-time clean or a recurring plan. You'll get the crew's name before they arrive." },
    ],
    faqs: [
      { q: "Are you actually local?", a: "Yes — Astro Maids is owned and staffed in Dallas. Our crews live in North Dallas, not two counties over." },
      { q: "Are you insured?", a: "Fully insured, and every cleaner is background-checked before they set foot in a home." },
      { q: "Do I have to be home?", a: "Most neighbors aren't. We'll arrange access however you're comfortable and text you when we finish." },
      { q: "What if something isn't right?", a: "The 24-Hour Astro Guarantee — tell us within a day and we come back and re-clean it free." },
      { q: "Do you bring supplies?", a: "Everything, including products safe around kids and pets. Tell us if you'd prefer we use yours." },
    ],
    formHeading: "Get your neighbor quote",
    formSub: "Tell us a little about your home. We'll send a flat price and a couple of open dates within one business hour.",
    extraField: "date",
    seo: {
      title: "House Cleaning for Dallas Neighbors | Astro Maids",
      description: `Locally owned house cleaning in Dallas, TX and North Dallas. Flat rates from $${STANDARD}, insured background-checked crews, and 10–20% off recurring plans.`,
      keywords: "house cleaning Dallas TX, local cleaning service North Dallas, maid service Dallas Texas, recurring house cleaning Dallas, Nextdoor cleaning service Dallas",
    },
  },
};

export const CAMPAIGN_LIST = Object.values(CAMPAIGNS);
