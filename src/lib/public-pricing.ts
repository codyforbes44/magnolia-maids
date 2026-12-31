import { getServiceRate, quoteVisit, type ServiceKey } from "./pricing";

/** Advertised founding-member visit: 2bd/2ba, under 1,200 sq ft, no extras. */
export function headlinePrice(service: ServiceKey): number {
  if (!["Standard Clean", "Bright Clean", "Deep Clean"].includes(service)) {
    return getServiceRate(service).base;
  }
  return quoteVisit({ service, frequency: "Biweekly", bedrooms: 2, bathrooms: 2, sqft: "s", addons: [], founder: true }).total;
}

export const HEADLINE_TERMS = "Founding-member rates for 2 bedrooms / 2 bathrooms under 1,200 sq ft, without add-ons. Fresh and Bright include biweekly savings; Deep includes the founder discount only. Other frequencies, larger homes and extras change your quote.";

/**
 * Explains a booking total next to the regular rate, so a founding-member price
 * never reads as contradicting a "from" price shown elsewhere on the site.
 */
export function foundingRateNote(quote: {
  regularTotal: number;
  savings: number;
  founderSavings: number;
  total: number;
}): { title: string; body: string } | null {
  if (quote.founderSavings <= 0) return null;
  const regular = quote.regularTotal + quote.savings;
  const plan = quote.savings > 0 ? `$${quote.savings} recurring-plan savings and ` : "";
  return {
    title: "Founding-member rate applied",
    body: `Regular rate for this visit: $${regular}. Your $${quote.total} includes ${plan}the founding-member rate — 15% off for life for our first 100 clients (−$${quote.founderSavings}). "From" prices elsewhere on the site are regular starting rates unless they are marked as founding rates.`,
  };
}
