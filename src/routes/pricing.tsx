import { HEADLINE_TERMS } from "@/lib/public-pricing";
import { CANCELLATION_POLICY, ECO_POLICY } from "@/lib/policies";
import { createFileRoute, Link } from "@tanstack/react-router";
import { useMemo, useState } from "react";
import { SiteNav } from "@/components/SiteNav";
import { QuoteCallCTA } from "@/components/QuoteCallCTA";
import { SiteFooter } from "@/components/SiteFooter";
import { AccountPromo } from "@/components/AccountPromo";
import { PartnerPerk } from "@/components/PartnerPerk";
import { ShareButtons } from "@/components/ShareButtons";
import { QuoteBreakdown } from "@/components/quote/QuoteBreakdown";
import { Check, Minus, Plus, Sparkles, Star, ShieldCheck, Clock, Leaf, X } from "lucide-react";
import {
  breadcrumbSchema,
  businessRef,
  areaServed,
  SERVICE_CATALOG,
  SITE_URL,
} from "@/lib/structured-data";
import {
  getServiceRate,
  FREQUENCY_RATES,
  INCLUDED_BEDROOMS,
  INCLUDED_BATHROOMS,
  addonsTotal,
  toQuoteSearch,
  clampBaths,
  countLabel,
  quoteVisit,
  type VisitQuote,
  type SqftBandKey,
  type AddonKey,
  type FrequencyKey,
  type ServiceKey,
  type QuoteSearch,
} from "@/lib/pricing";
import { AddonPicker, SqftPicker } from "@/components/HomeDetailsPicker";
import { HeroBackground } from "@/components/HeroBackground";
import heroPricing from "@/assets/hero-pricing.webp";

export const Route = createFileRoute("/pricing")({
  component: PricingPage,
  head: () => ({
    meta: [
      { title: "House Cleaning Prices in Dallas, TX | Astro Maids" },
      {
        name: "description",
        content:
          "Transparent house cleaning prices for Dallas, TX homes. Weekly, biweekly, monthly, and one-time rates with no surprise fees or contracts.",
      },
      {
        name: "keywords",
        content:
          "house cleaning prices Dallas TX, maid service cost Dallas Texas, cleaning rates North Dallas, weekly cleaning service Dallas",
      },
      { property: "og:title", content: "House Cleaning Prices in Dallas, TX | Astro Maids" },
      {
        property: "og:description",
        content:
          "Fresh, Bright, and Deep packages with clear per-home pricing for North Dallas and the Park Cities.",
      },
      { property: "og:url", content: "https://astromaids.com/pricing" },
      { property: "og:image", content: "https://astromaids.com/og-astro-maids.jpg" },
      { name: "twitter:image", content: "https://astromaids.com/og-astro-maids.jpg" },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
    links: [{ rel: "canonical", href: "https://astromaids.com/pricing" }],
    scripts: [
      {
        type: "application/ld+json",
        children: JSON.stringify(
          breadcrumbSchema([
            { name: "Home", path: "/" },
            { name: "House Cleaning Prices in Dallas, TX", path: "/pricing" },
          ]),
        ),
      },
      {
        type: "application/ld+json",
        children: JSON.stringify({
          "@context": "https://schema.org",
          "@type": "OfferCatalog",
          name: "House cleaning prices in Dallas, TX",
          url: `${SITE_URL}/pricing`,
          provider: businessRef,
          areaServed,
          itemListElement: SERVICE_CATALOG.map((s, i) => ({
            "@type": "Offer",
            position: i + 1,
            price: s.price,
            priceCurrency: "USD",
            availability: "https://schema.org/PreOrder",
            url: `${SITE_URL}/booking`,
            itemOffered: {
              "@type": "Service",
              name: s.name,
              description: s.description,
              provider: businessRef,
              areaServed,
            },
          })),
        }),
      },
      {
        type: "application/ld+json",
        children: JSON.stringify({
          "@context": "https://schema.org",
          "@type": "FAQPage",
          "@id": `${SITE_URL}/pricing#faq`,
          url: `${SITE_URL}/pricing`,
          inLanguage: "en-US",
          about: businessRef,
          mainEntity: FAQS.map((f) => ({
            "@type": "Question",
            name: f.q,
            acceptedAnswer: { "@type": "Answer", text: f.a },
          })),
        }),
      },
    ],
  }),
});

type Frequency = "one" | "monthly" | "biweekly" | "weekly";

const DISC = (k: "One-time" | "Monthly" | "Biweekly" | "Weekly") =>
  FREQUENCY_RATES.find((f) => f.key === k)?.discount ?? 0;

const FREQS: { id: Frequency; label: string; sub: string; discount: number; badge?: string }[] = [
  { id: "one", label: "One-time", sub: "Single visit", discount: DISC("One-time") },
  {
    id: "monthly",
    label: "Monthly",
    sub: "Every 4 weeks",
    discount: DISC("Monthly"),
    badge: `Save ${Math.round(DISC("Monthly") * 100)}%`,
  },
  {
    id: "biweekly",
    label: "Biweekly",
    sub: "Every 2 weeks",
    discount: DISC("Biweekly"),
    badge: `Save ${Math.round(DISC("Biweekly") * 100)}%`,
  },
  {
    id: "weekly",
    label: "Weekly",
    sub: "Every week",
    discount: DISC("Weekly"),
    badge: "Best value",
  },
];

const TIERS = [
  {
    id: "fresh",
    name: "Fresh",
    service: "Standard Clean" as ServiceKey,
    tagline: "Regular upkeep",
    base: getServiceRate("Standard Clean").base,
    perBed: getServiceRate("Standard Clean").perBed,
    perBath: getServiceRate("Standard Clean").perBath,
    emoji: "🌿",
    features: [
      "Dust, vacuum, mop",
      "Kitchen & bathrooms",
      "Trash & tidy",
      "Eco-safe products included",
      "Same crew each visit",
    ],
  },
  {
    id: "bright",
    name: "Bright",
    service: "Bright Clean" as ServiceKey,
    tagline: "Most complete upkeep",
    base: getServiceRate("Bright Clean").base,
    perBed: getServiceRate("Bright Clean").perBed,
    perBath: getServiceRate("Bright Clean").perBath,
    emoji: "✨",
    highlight: true,
    features: [
      "Everything in Fresh",
      "Inside microwave",
      "Baseboards & vents",
      "Beds made, linens changed",
      "Interior door wipe-down",
    ],
  },
  {
    id: "deep",
    name: "Deep",
    service: "Deep Clean" as ServiceKey,
    tagline: "Seasonal reset",
    base: getServiceRate("Deep Clean").base,
    perBed: getServiceRate("Deep Clean").perBed,
    perBath: getServiceRate("Deep Clean").perBath,
    emoji: "💎",
    features: [
      "Everything in Bright",
      "Inside oven & fridge",
      "Tile & grout scrub",
      "Windows & tracks",
      "Cabinet fronts detailed",
    ],
  },
] as const;

const COMPARE_ROWS: {
  label: string;
  values: [boolean | string, boolean | string, boolean | string];
}[] = [
  { label: "Dust, vacuum & mop", values: [true, true, true] },
  { label: "Kitchen & bathrooms", values: [true, true, true] },
  { label: "Eco-safe products included", values: [true, true, true] },
  { label: "Baseboards & vents", values: [false, true, true] },
  { label: "Inside microwave", values: [false, true, true] },
  { label: "Linens & beds made", values: [false, true, true] },
  { label: "Inside oven & fridge", values: [false, false, true] },
  { label: "Tile & grout scrub", values: [false, false, true] },
  { label: "Windows & tracks", values: [false, false, true] },
  { label: "Avg. visit length", values: ["2h", "3h", "5h"] },
];

const FAQS = [
  {
    q: "Do I need to be home?",
    a: "Nope. Most Astro Maids clients give us a code or lockbox. We text a photo when we lock up.",
  },
  {
    q: "What if I'm not happy?",
    a: "Our 24-hour Astro Guarantee: tell us within a day and we'll re-clean the area free.",
  },
  {
    q: "Are supplies included?",
    a: `Yes — pro-grade products, microfiber, and vacuums. ${ECO_POLICY}`,
  },
  {
    q: "Can I skip, reschedule or cancel a visit?",
    a: CANCELLATION_POLICY,
  },
  {
    q: "Do prices change over time?",
    a: "Your rate is locked as long as your plan is active. Add a bedroom and we'll re-quote first.",
  },
];

function PricingPage() {
  const [freq, setFreq] = useState<Frequency>("biweekly");
  const [beds, setBeds] = useState(2);
  const [baths, setBaths] = useState(2);
  const [sqft, setSqft] = useState<SqftBandKey>("s");
  const [addons, setAddons] = useState<AddonKey[]>([]);
  const [openFaq, setOpenFaq] = useState<number | null>(0);

  const discount = FREQS.find((f) => f.id === freq)?.discount ?? 0;
  const frequencyKey: FrequencyKey =
    freq === "one"
      ? "One-time"
      : freq === "monthly"
        ? "Monthly"
        : freq === "weekly"
          ? "Weekly"
          : "Biweekly";
  const extras = useMemo(() => addonsTotal(addons), [addons]);
  const toggleAddon = (key: AddonKey) =>
    setAddons((prev) => (prev.includes(key) ? prev.filter((a) => a !== key) : [...prev, key]));

  const priced = useMemo(
    () =>
      TIERS.map((t) => {
        const quote = quoteVisit({
          service: t.service,
          frequency: frequencyKey,
          bedrooms: beds,
          bathrooms: baths,
          sqft,
          addons,
        });
        return {
          ...t,
          quote,
          raw: quote.raw + quote.extras,
          final: quote.total,
          saved: quote.totalSavings,
          oneTime: quoteVisit({
            service: t.service,
            frequency: "One-time",
            bedrooms: beds,
            bathrooms: baths,
            sqft,
            addons,
          }).total,
          search: toQuoteSearch({
            service: t.service,
            frequency: getServiceRate(t.service).recurring ? frequencyKey : "One-time",
            bedrooms: beds,
            bathrooms: baths,
            sqft,
            addons,
          }),
        };
      }),
    [beds, baths, sqft, discount, extras, addons, frequencyKey],
  );

  return (
    <div className="min-h-screen bg-background">
      <SiteNav />

      {/* Hero */}
      <section className="relative overflow-hidden bg-brand-wash">
        <HeroBackground src={heroPricing} position="center 45%" />
        <div className="pointer-events-none absolute -top-16 -left-10 h-64 w-64 rounded-full bg-primary/10 blur-3xl" />
        <div className="pointer-events-none absolute -bottom-16 -right-10 h-64 w-64 rounded-full bg-accent/20 blur-3xl" />
        <div className="relative mx-auto max-w-7xl px-4 sm:px-5 md:px-8 pt-12 pb-16 md:pt-20 md:pb-24 text-center">
          <span className="inline-flex items-center gap-2 rounded-full bg-card/70 backdrop-blur px-4 py-1.5 text-xs font-bold text-primary uppercase tracking-wider ring-1 ring-primary/20">
            <Sparkles className="h-3.5 w-3.5" /> Transparent pricing
          </span>
          <h1 className="mt-4 font-display text-4xl sm:text-5xl md:text-7xl font-semibold tracking-tight">
            House Cleaning Prices in{" "}
            <span className="relative inline-block">
              <span className="relative z-10 text-brand">Dallas, TX</span>
              <span className="absolute inset-x-0 -bottom-1 h-3 bg-silver/60 -z-0 rounded-sm" />
            </span>
          </h1>
          <p className="mt-4 sm:mt-5 max-w-2xl mx-auto text-base sm:text-lg text-muted-foreground">
            Slide, tap, and see your flat rate update in real time. Recurring visits save up to{" "}
            <b className="text-foreground">20%</b>.
          </p>
          <p className="mt-2 text-sm text-muted-foreground">
            Every rate includes a {INCLUDED_BEDROOMS} bedroom / {INCLUDED_BATHROOMS} bathroom home —
            extra rooms are priced per room, never per hour.
          </p>
          <div className="mt-6 flex flex-wrap items-center justify-center gap-x-4 gap-y-2 text-xs sm:text-sm text-muted-foreground">
            <span className="inline-flex items-center gap-1.5">
              <ShieldCheck className="h-4 w-4 text-primary" /> 24hr Astro Guarantee
            </span>
            <span className="inline-flex items-center gap-1.5">
              <Star className="h-4 w-4 text-silver fill-silver" /> Recurring-plan savings
            </span>
            <span className="inline-flex items-center gap-1.5">
              <Leaf className="h-4 w-4 text-primary" /> Eco-safe products by default
            </span>
          </div>
        </div>
      </section>

      <p className="mx-auto max-w-6xl px-4 pt-5 pb-12 text-sm text-muted-foreground">{HEADLINE_TERMS}</p>
      {/* Interactive controls */}
      <section className="mx-auto max-w-6xl px-4 sm:px-5 md:px-8 -mt-8 md:-mt-12 relative z-10">
        <div className="rounded-3xl bg-card border border-border shadow-brand p-4 sm:p-6 md:p-8">
          <h2 className="sr-only">Build your Dallas cleaning quote</h2>
          <div className="grid gap-6 md:grid-cols-[1fr_auto_1fr] md:items-center">
            {/* Frequency */}
            <div>
              <div className="text-xs font-bold uppercase tracking-wider text-muted-foreground mb-3">
                How often?
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                {FREQS.map((f) => {
                  const active = freq === f.id;
                  return (
                    <button
                      key={f.id}
                      onClick={() => setFreq(f.id)}
                      className={
                        "relative rounded-2xl px-3 py-3 text-left transition border " +
                        (active
                          ? "bg-brand-band text-primary-foreground border-transparent shadow-brand"
                          : "bg-secondary/40 border-border hover:border-primary/40")
                      }
                    >
                      <div className="text-sm font-bold">{f.label}</div>
                      <div
                        className={
                          "text-[11px] " +
                          (active ? "text-primary-foreground/80" : "text-muted-foreground")
                        }
                      >
                        {f.sub}
                      </div>
                      {f.badge && (
                        <span
                          className={
                            "absolute -top-2 -right-2 text-[10px] font-bold px-2 py-0.5 rounded-full " +
                            (active
                              ? "bg-silver text-foreground"
                              : "bg-accent text-accent-foreground")
                          }
                        >
                          {f.badge}
                        </span>
                      )}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="hidden md:block h-24 w-px bg-border" />

            {/* Home size steppers */}
            <div className="grid grid-cols-1 min-[420px]:grid-cols-2 gap-3 sm:gap-4">
              <Stepper label="Bedrooms" value={beds} onChange={setBeds} min={1} max={6} />
              <Stepper
                label="Bathrooms"
                value={baths}
                onChange={(n) => setBaths(clampBaths(n))}
                min={1}
                max={6}
                step={0.5}
              />
            </div>
          </div>

          {/* Square footage band — same tiers the booking wizard uses */}
          <div className="mt-6 border-t border-border pt-6">
            <SqftPicker value={sqft} onChange={setSqft} />
          </div>

          {/* Add-ons — same catalog the booking wizard uses */}
          <div className="mt-6 border-t border-border pt-6">
            <div className="flex items-center justify-between gap-3 mb-3">
              <div className="text-xs font-bold uppercase tracking-wider text-muted-foreground">
                Add-ons (optional)
              </div>
              <span className="text-xs text-muted-foreground">
                {extras > 0 ? `+$${extras} added to every tier` : "Tap to add · price updates live"}
              </span>
            </div>
            <AddonPicker selected={addons} onToggle={toggleAddon} />
          </div>
        </div>
      </section>

      {/* Tier cards */}
      <section className="mx-auto max-w-6xl px-4 sm:px-5 md:px-8 py-12 md:py-16">
        <h2 className="sr-only">Cleaning plans and flat rates</h2>
        <div className="grid gap-4 sm:gap-6 md:grid-cols-3">
          {priced.map((t) => (
            <TierCard key={t.id} tier={t} discount={discount} />
          ))}
        </div>
      </section>

      {/* Savings strip */}
      <SavingsStrip priced={priced} freq={freq} discount={discount} />

      {/* Comparison */}
      <section className="mx-auto max-w-6xl px-4 sm:px-5 md:px-8 py-12 md:py-16">
        <div className="text-center mb-8 md:mb-10">
          <h2 className="font-display text-3xl sm:text-4xl md:text-5xl font-semibold">
            Compare what's inside
          </h2>
          <p className="mt-3 text-sm sm:text-base text-muted-foreground">
            Every checkmark is included in the flat rate. Zero upsells at your door.
          </p>
        </div>
        <div className="overflow-hidden rounded-2xl sm:rounded-3xl border border-border bg-card">
          <div className="grid grid-cols-[1.2fr_repeat(3,minmax(0,1fr))] bg-brand-wash text-[11px] sm:text-sm font-bold">
            <div className="p-2.5 md:p-5 text-muted-foreground">Feature</div>
            {TIERS.map((t) => (
              <div
                key={t.id}
                className={
                  "p-2.5 md:p-5 text-center " +
                  ((t as { highlight?: boolean }).highlight
                    ? "bg-brand-band text-primary-foreground"
                    : "")
                }
              >
                <div className="text-sm sm:text-lg leading-tight">
                  <span className="block sm:inline">{t.emoji}</span> {t.name}
                </div>
              </div>
            ))}
          </div>
          {COMPARE_ROWS.map((row, i) => (
            <div
              key={row.label}
              className={
                "grid grid-cols-[1.2fr_repeat(3,minmax(0,1fr))] items-center text-[11px] sm:text-sm " +
                (i % 2 ? "bg-secondary/30" : "")
              }
            >
              <div className="p-2.5 md:p-5 font-medium">{row.label}</div>
              {row.values.map((v, j) => (
                <div key={j} className="p-2.5 md:p-5 text-center">
                  {v === true ? (
                    <Check className="h-4 w-4 sm:h-5 sm:w-5 text-primary mx-auto" />
                  ) : v === false ? (
                    <X className="h-4 w-4 sm:h-5 sm:w-5 text-muted-foreground/40 mx-auto" />
                  ) : (
                    <span className="inline-flex items-center justify-center gap-1 text-muted-foreground">
                      <Clock className="hidden sm:block h-3.5 w-3.5" /> {v}
                    </span>
                  )}
                </div>
              ))}
            </div>
          ))}
        </div>
      </section>

      {/* Guarantee band */}
      <section className="mx-auto max-w-6xl px-4 sm:px-5 md:px-8 pb-12 md:pb-16">
        <div className="rounded-2xl sm:rounded-3xl bg-brand-band text-primary-foreground p-6 sm:p-8 md:p-12 relative overflow-hidden">
          <Star className="absolute -bottom-6 -right-6 h-48 w-48 text-primary-foreground/10" />
          <div className="grid md:grid-cols-3 gap-6 md:gap-8 relative">
            <Perk
              icon={<ShieldCheck className="h-6 w-6" />}
              title="24-hour Astro Guarantee"
              body="Not thrilled? We'll return within 24 hours and re-clean at no cost."
            />
            <Perk
              icon={<Sparkles className="h-6 w-6" />}
              title="Flat-rate, no upsells"
              body="You see the number before we arrive. What we quote is what you pay."
            />
            <Perk
              icon={<Leaf className="h-6 w-6" />}
              title="Eco & pet friendly"
              body="Eco-safe, plant-based products included by default at no charge — safe for tiny toes and wet noses."
            />
          </div>
        </div>
      </section>

      {/* FAQ */}
      <section className="mx-auto max-w-3xl px-4 sm:px-5 md:px-8 pb-12 md:pb-16">
        <div className="text-center mb-8">
          <h2 className="font-display text-3xl sm:text-4xl md:text-5xl font-semibold">
            Little questions, honest answers
          </h2>
        </div>
        <div className="space-y-3">
          {FAQS.map((item, i) => {
            const open = openFaq === i;
            return (
              <div
                key={item.q}
                className="rounded-2xl border border-border bg-card overflow-hidden"
              >
                <button
                  onClick={() => setOpenFaq(open ? null : i)}
                  className="w-full flex items-center justify-between gap-3 p-4 sm:p-5 text-left"
                >
                  <span className="font-bold text-sm sm:text-base">{item.q}</span>
                  <span
                    className={
                      "h-8 w-8 shrink-0 rounded-full bg-secondary flex items-center justify-center transition " +
                      (open ? "rotate-45" : "")
                    }
                  >
                    <Plus className="h-4 w-4" />
                  </span>
                </button>
                {open && (
                  <div className="px-4 sm:px-5 pb-5 text-sm sm:text-base text-muted-foreground">
                    {item.a}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </section>

      {/* CTA */}
      <section className="mx-auto max-w-6xl px-4 sm:px-5 md:px-8 pb-16 md:pb-24">
        <div className="rounded-2xl sm:rounded-3xl bg-brand-wash p-6 sm:p-10 md:p-14 text-center relative overflow-hidden">
          <div className="pointer-events-none absolute -top-10 left-10 h-40 w-40 rounded-full bg-accent/30 blur-3xl" />
          <h3 className="font-display text-2xl sm:text-3xl md:text-4xl font-semibold">
            Ready when you are.
          </h3>
          <p className="mt-3 text-sm sm:text-base text-muted-foreground max-w-xl mx-auto">
            Your {countLabel(beds)} bd / {countLabel(baths)} ba setup carries straight into your
            quote — no scheduling required.
          </p>
          <Link
            to="/quote"
            search={priced[1]?.search}
            className="mt-6 inline-flex w-full sm:w-auto items-center justify-center gap-2 rounded-full bg-brand-band text-primary-foreground px-8 py-4 font-bold shadow-brand hover:brightness-110 transition"
          >
            Get my quote <Sparkles className="h-4 w-4" />
          </Link>
        </div>
      </section>

      <PartnerPerk />
      <section className="mx-auto max-w-7xl px-4 sm:px-5 md:px-8 pb-8">
        <AccountPromo variant="strip" />
      </section>
      <QuoteCallCTA
        heading="See your exact price in about 60 seconds"
        body="Every quote is flat-rate and shown before you book. Questions? Call our Dallas team."
      />
      <ShareButtons
        path="/pricing"
        title={"Cleaning Prices in Dallas, TX | Astro Maids"}
        description={"Transparent flat-rate house cleaning pricing for Dallas homes."}
      />
      <SiteFooter />
    </div>
  );
}

function Stepper({
  label,
  value,
  onChange,
  min,
  max,
  step = 1,
}: {
  label: string;
  value: number;
  onChange: (n: number) => void;
  min: number;
  max: number;
  step?: number;
}) {
  return (
    <div>
      <div className="text-xs font-bold uppercase tracking-wider text-muted-foreground mb-3">
        {label}
      </div>
      <div className="flex items-center gap-2 rounded-2xl bg-secondary/40 border border-border p-1.5">
        <button
          onClick={() => onChange(Math.max(min, value - step))}
          className="h-11 w-11 shrink-0 md:h-10 md:w-10 rounded-xl bg-card border border-border hover:border-primary/40 flex items-center justify-center transition disabled:opacity-40"
          disabled={value <= min}
          aria-label={`Decrease ${label}`}
        >
          <Minus className="h-4 w-4" />
        </button>
        <div className="flex-1 text-center">
          <div className="font-display text-2xl font-semibold leading-none tabular-nums">
            {countLabel(value)}
          </div>
          <div className="text-[10px] text-muted-foreground uppercase tracking-wider">
            {value === 1 ? label.slice(0, -1) : label}
          </div>
        </div>
        <button
          onClick={() => onChange(Math.min(max, value + step))}
          className="h-11 w-11 shrink-0 md:h-10 md:w-10 rounded-xl bg-card border border-border hover:border-primary/40 flex items-center justify-center transition disabled:opacity-40"
          disabled={value >= max}
          aria-label={`Increase ${label}`}
        >
          <Plus className="h-4 w-4" />
        </button>
      </div>
    </div>
  );
}

function TierCard({
  tier,
  discount,
}: {
  tier: (typeof TIERS)[number] & {
    final: number;
    raw: number;
    saved: number;
    quote: VisitQuote;
    search: QuoteSearch;
  };
  discount: number;
}) {
  const price = tier.final;
  const highlight = (tier as { highlight?: boolean }).highlight === true;
  return (
    <div
      className={
        "relative rounded-2xl sm:rounded-3xl border p-5 sm:p-7 md:p-8 flex flex-col transition-transform duration-300 hover:-translate-y-1 " +
        (highlight
          ? "bg-brand-band text-primary-foreground border-transparent shadow-brand md:-translate-y-3"
          : "bg-card border-border hover:shadow-brand")
      }
    >
      {highlight && (
        <span className="absolute -top-3 left-1/2 -translate-x-1/2 bg-silver text-foreground text-xs font-bold px-3 py-1 rounded-full shadow">
          ⭐ Best value
        </span>
      )}
      <div className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1">
        <h2 className="font-display text-xl sm:text-2xl font-semibold">
          <span className="mr-1">{tier.emoji}</span> {tier.name}
        </h2>
        <span
          className={
            (highlight ? "text-primary-foreground/80" : "text-muted-foreground") +
            " text-xs sm:text-sm"
          }
        >
          {tier.tagline}
        </span>
      </div>
      <div className="mt-4 sm:mt-5 flex items-end gap-1">
        <span className="font-display text-4xl sm:text-5xl font-semibold tracking-tight">
          ${price}
        </span>
        <span
          className={(highlight ? "text-primary-foreground/80" : "text-muted-foreground") + " mb-2"}
        >
          / visit
        </span>
      </div>
      {tier.saved > 0 && (
        <div className="mt-1 flex items-center gap-2 text-xs">
          <span
            className={
              highlight
                ? "line-through text-primary-foreground/60"
                : "line-through text-muted-foreground"
            }
          >
            ${tier.raw}
          </span>
          <span
            className={
              "font-bold px-2 py-0.5 rounded-full " +
              (highlight ? "bg-silver text-foreground" : "bg-primary/10 text-primary")
            }
          >
            You save ${tier.saved}
          </span>
        </div>
      )}
      <QuoteBreakdown quote={tier.quote} />
      <ul className="mt-5 sm:mt-6 space-y-2.5 sm:space-y-3 text-sm flex-1">
        {tier.features.map((f) => (
          <li key={f} className="flex gap-2">
            <Check
              className={"h-4 w-4 mt-0.5 shrink-0 " + (highlight ? "text-silver" : "text-primary")}
            />
            <span>{f}</span>
          </li>
        ))}
      </ul>
      <Link
        to="/quote"
        search={tier.search}
        className={
          "mt-6 sm:mt-8 inline-flex w-full items-center justify-center rounded-full px-5 py-3 text-sm sm:text-base font-bold transition " +
          (highlight
            ? "bg-card text-primary hover:bg-secondary"
            : "bg-accent text-accent-foreground hover:brightness-105")
        }
      >
        Continue with {tier.name} — ${tier.final}
      </Link>
    </div>
  );
}

function SavingsStrip({
  priced,
  freq,
  discount,
}: {
  priced: { final: number; oneTime: number; name: string; search: QuoteSearch }[];
  freq: Frequency;
  discount: number;
}) {
  if (discount === 0) return null;
  const bright = priced.find((p) => p.name === "Bright")!;
  const visitsPerYear = freq === "weekly" ? 52 : freq === "biweekly" ? 26 : 12;
  const yearly = bright.final * visitsPerYear;
  // Savings against the one-time rate shown for the same home on this page.
  const saved = (bright.oneTime - bright.final) * visitsPerYear;
  if (saved <= 0) return null;
  return (
    <section className="mx-auto max-w-6xl px-4 sm:px-5 md:px-8">
      <div className="rounded-2xl sm:rounded-3xl bg-gradient-to-r from-primary/10 via-accent/20 to-silver/20 border border-border p-5 sm:p-6 md:p-8 flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="min-w-0">
          <div className="text-sm font-bold uppercase tracking-wider text-primary">
            Recurring savings
          </div>
          <div className="mt-1 font-display text-xl sm:text-2xl md:text-3xl font-semibold text-balance">
            You'd save <span className="text-brand">${saved}</span> per year on Bright.
          </div>
          <div className="text-xs sm:text-sm text-muted-foreground">
            {visitsPerYear} visits × ${bright.final} = ${yearly.toLocaleString()} a year, instead of{" "}
            {visitsPerYear} × ${bright.oneTime} at the one-time rate (${bright.oneTime - bright.final} saved per visit).
          </div>
        </div>
        <Link
          to="/quote"
          search={bright.search}
          className="inline-flex w-full md:w-auto shrink-0 items-center justify-center rounded-full bg-brand-band text-primary-foreground px-6 py-3 font-bold hover:brightness-110 transition whitespace-nowrap"
        >
          Lock in this rate
        </Link>
      </div>
    </section>
  );
}

function Perk({ icon, title, body }: { icon: React.ReactNode; title: string; body: string }) {
  return (
    <div>
      <div className="h-12 w-12 rounded-2xl bg-card/15 flex items-center justify-center mb-3">
        {icon}
      </div>
      <div className="font-display text-xl font-semibold">{title}</div>
      <p className="mt-1 text-primary-foreground/80 text-sm">{body}</p>
    </div>
  );
}
