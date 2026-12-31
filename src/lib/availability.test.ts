import { describe, expect, it } from "vitest";
import { OPENING_DATE, checkDate, earliestDate, toISODate } from "./availability";

describe("Grand opening scheduling rules (February 1, 2027)", () => {
  const beforeOpening = new Date(2026, 11, 29); // Dec 29, 2026

  it("uses February 1, 2027 as the official opening date", () => {
    expect(OPENING_DATE).toBe("2027-02-01");
  });

  it("floors earliestDate to February 1, 2027 before opening day", () => {
    expect(toISODate(earliestDate("Standard Clean", beforeOpening))).toBe("2027-02-01");
    expect(toISODate(earliestDate("Airbnb Turnover", beforeOpening))).toBe("2027-02-01");
  });

  it("rejects dates before February 1, 2027 with the February 1, 2027 opening message", () => {
    const res = checkDate("2027-01-29", "Standard Clean", beforeOpening);
    expect(res.available).toBe(false);
    expect(res.reason).toBe("Our first cleanings start on opening day, February 1, 2027.");
  });

  it("allows booking on Monday, February 1, 2027", () => {
    const res = checkDate("2027-02-01", "Standard Clean", beforeOpening);
    expect(res.available).toBe(true);
  });

  it("keeps Saturdays unavailable in the booking calendar", () => {
    const res = checkDate("2027-02-06", "Standard Clean", beforeOpening);
    expect(res.available).toBe(false);
    expect(res.reason).toBe("Saturday windows are by request only by phone or message, not through the calendar.");
  });
});
