/**
 * "What's included?" comparison matrix for /services.
 * Defaults live in code; admins can override them from /admin/services-included,
 * which stores the matrix in site_content (scope "services", key "included_matrix").
 */

export const INCLUDED_SCOPE = "services";
export const INCLUDED_KEY = "included_matrix";

export type IncludedServiceKey =
  | "standard"
  | "bright"
  | "deep"
  | "airbnb"
  | "move"
  | "prep"
  | "party";

export type IncludedRow = { label: string; services: IncludedServiceKey[] };

export const INCLUDED_SERVICE_KEYS: IncludedServiceKey[] = [
  "standard",
  "bright",
  "deep",
  "airbnb",
  "move",
  "prep",
  "party",
];

export const INCLUDED_SERVICE_TITLES: Record<IncludedServiceKey, string> = {
  standard: "Fresh",
  bright: "Bright Clean",
  deep: "Deep Clean",
  airbnb: "Airbnb Turnover",
  move: "Move In / Out",
  prep: "Pre-Event Prep",
  party: "Post-Event Clean",
};

/**
 * label, then a checked flag per service in INCLUDED_SERVICE_KEYS order.
 * Fresh is the base clean; Bright adds baseboards, doors, interior windows and
 * appliance fronts; Deep adds vents, light fixtures, inside appliances and grout.
 */
const DEFAULT_MATRIX: [string, ...boolean[]][] = [
  ["Dust, vacuum & mop", true, true, true, true, true, true, false],
  ["Kitchen & bathrooms cleaned", true, true, true, true, true, true, true],
  ["Beds made & trash out", true, true, true, true, false, true, true],
  ["Baseboards & interior doors", false, true, true, false, true, false, false],
  ["Interior windows", false, true, true, false, true, false, false],
  ["Appliance fronts", false, true, true, false, true, false, false],
  ["Vents & light fixtures", false, false, true, false, true, false, false],
  ["Inside appliances", false, false, true, false, true, false, false],
  ["Grout scrubbing", false, false, true, false, true, false, false],
  ["Inside cabinets & drawers", false, false, false, false, true, false, false],
  ["Linen swap & bed staging", false, false, false, true, false, true, false],
  ["Guest room & guest bath detail", false, false, false, true, false, true, false],
  ["Photo checklist per visit", false, false, false, true, false, false, false],
  ["Same or next-day availability", false, false, false, true, false, true, true],
  ["Stain & odor treatment", false, false, false, false, false, false, true],
  ["Saturday windows by request", false, false, false, true, false, false, true],
  ["Supply restock check", false, false, false, true, false, false, false],
];

export const DEFAULT_INCLUDED_ROWS: IncludedRow[] = DEFAULT_MATRIX.map(([label, ...flags]) => ({
  label,
  services: INCLUDED_SERVICE_KEYS.filter((_, i) => flags[i] === true),
}));

/** Accepts the stored JSON shape and returns clean rows, or null when unusable. */
export function parseIncludedRows(value: unknown): IncludedRow[] | null {
  if (!Array.isArray(value)) return null;
  const rows: IncludedRow[] = [];
  for (const raw of value) {
    if (!raw || typeof raw !== "object") continue;
    const label = (raw as { label?: unknown }).label;
    if (typeof label !== "string" || !label.trim()) continue;
    const services = (raw as { services?: unknown }).services;
    const list = Array.isArray(services)
      ? INCLUDED_SERVICE_KEYS.filter((k) => (services as unknown[]).includes(k))
      : [];
    rows.push({ label: label.trim(), services: list });
  }
  return rows.length ? rows : null;
}
