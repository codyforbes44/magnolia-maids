import { describe, expect, it } from "vitest";
import { CANCELLATION_POLICY } from "./policies";
import { ADDONS, SERVICE_RATES, getAddon } from "./pricing";
import { SERVICE_AREA_PAGES } from "./service-areas";
import { CAMPAIGNS } from "./campaigns";
import { campaignLeadSchema } from "./campaign-lead-schema";
import { LIVE_AVATAR_ENABLED } from "./avatar-access";
import { faqs } from "./faq";

describe("Site-wide policies", () => {
  it("uses the one cancellation policy, word for word, in the FAQ", () => {
    expect(CANCELLATION_POLICY).toBe(
      "Free to reschedule, skip or cancel up to 24 hours before your visit. Inside 24 hours we will always try to move you first at no charge; if a visit is cancelled same-day or our crew is locked out after dispatch, a fee of up to 50% of the visit may apply.",
    );
    expect(faqs.find((f) => f.q === "Can I reschedule or cancel?")?.a).toBe(CANCELLATION_POLICY);
  });

  it("includes eco products by default: no eco add-on is sold", () => {
    expect(getAddon("eco")).toBeUndefined();
    expect(ADDONS.some((a) => /eco/i.test(a.label))).toBe(false);
  });

  it("does not offer Office Cleaning", () => {
    expect(SERVICE_RATES.some((r) => r.key === "Office Cleaning")).toBe(false);
  });

  it("keeps live video on with Miya's approved face", () => {
    expect(LIVE_AVATAR_ENABLED).toBe(true);
  });
});

describe("Service-area pages use the founding rates", () => {
  it("quotes Fresh $122 / Bright $166 / Deep $280 and never $169 / $229 / $329", () => {
    for (const area of SERVICE_AREA_PAGES) {
      const text = JSON.stringify(area);
      expect(text).toContain("Fresh · from $122");
      expect(text).toContain("Bright Clean · from $166");
      expect(text).toContain("Deep Clean · from $280");
      expect(text).not.toMatch(/\$(169|229|329)\b/);
      expect(text).not.toContain("Standard Clean ·");
    }
  });
  it("matches the Airbnb page on Collin County: from $139, 2 bed / 2 bath $209", () => {
    const text = JSON.stringify(SERVICE_AREA_PAGES.find((a) => a.slug === "collin-county"));
    expect(text).toContain("Airbnb Turnover · from $139");
    expect(text).toContain("a 2 bed / 2 bath turnover is $209");
  });
});

describe("Campaigns", () => {
  it("prices the Host Weekend example for one 3 bed / 2 bath home", () => {
    const text = JSON.stringify(CAMPAIGNS["summer-on-the-lake"]);
    expect(text).toContain(
      "Pre-Event Prep $214 and Post-Event Clean $244, booked together for 10% off — $412 for a 3 bed / 2 bath.",
    );
  });
  it("dates Holiday Ready to the 2027 season", () => {
    expect(CAMPAIGNS["holiday-ready"].season).toBe("Nov 1 – Dec 20, 2027");
  });
  it("needs the neighbor's contact details and consent on a referral", () => {
    const base = { campaign: "referral-week" as const, name: "Sam", email: "sam@example.com", referralName: "Pat" };
    expect(campaignLeadSchema.safeParse(base).success).toBe(false);
    expect(campaignLeadSchema.safeParse({ ...base, referralPhone: "214-555-0123" }).success).toBe(false);
    expect(
      campaignLeadSchema.safeParse({ ...base, referralEmail: "pat@example.com", referralConsent: true }).success,
    ).toBe(true);
  });
});

describe("Booking summary explains founding-member prices", () => {
  it("relates an Airbnb Turnover total to its regular rate", async () => {
    const { quoteVisit } = await import("./pricing");
    const { foundingRateNote } = await import("./public-pricing");
    const q = quoteVisit({ service: "Airbnb Turnover", frequency: "Biweekly", bedrooms: 2, bathrooms: 2, sqft: "s" });
    const note = foundingRateNote(q);
    expect(q.total).toBe(108);
    expect(note?.title).toBe("Founding-member rate applied");
    expect(note?.body).toContain("Regular rate for this visit: $149");
    expect(note?.body).toContain("15% off for life for our first 100 clients");
  });
  it("relates a Move In / Out total to its regular rate", async () => {
    const { quoteVisit } = await import("./pricing");
    const { foundingRateNote } = await import("./public-pricing");
    const q = quoteVisit({ service: "Move In / Out", frequency: "One-time", bedrooms: 2, bathrooms: 2, sqft: "s" });
    expect(q.total).toBe(305);
    expect(foundingRateNote(q)?.body).toContain("Regular rate for this visit: $359");
  });
});
