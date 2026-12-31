import { describe, expect, it } from "vitest";
import { bookingConfirmationMessage, bookingReference } from "./booking-reference";

describe("booking reference", () => {
  it("is a short AM- code taken from the saved booking", () => {
    expect(bookingReference("3f9a1c2e-77b4-4c1d-9a10-000000000000")).toBe("AM-3F9A1C2E");
  });
});

describe("Miya's booking confirmation", () => {
  const base = { reference: "AM-3F9A1C2E", price: 122, service: "Fresh Clean", date: "2027-02-01", window: "Morning (8:00–11:00 AM)", email: "pat@example.com" };
  it("includes the reference, the price and all three next steps", () => {
    const { say, nextSteps } = bookingConfirmationMessage({ ...base, emailSent: true });
    expect(say).toContain("AM-3F9A1C2E");
    expect(say).toContain("$122");
    expect(say).toContain("confirmation email is on its way to pat@example.com");
    expect(say).toContain("reminder closer to the date");
    expect(say).toContain("within one business hour");
    expect(nextSteps).toHaveLength(3);
  });
  it("does not claim an email was sent when it was not", () => {
    const { say } = bookingConfirmationMessage({ ...base, emailSent: false });
    expect(say).not.toContain("on its way");
    expect(say).toContain("couldn't send the confirmation email");
  });
});

describe("booking confirmation email", () => {
  it("shows the reference, the price and the reminder step", async () => {
    const { bookingConfirmationCustomer } = await import("./email/templates");
    const { html } = bookingConfirmationCustomer({
      id: "3f9a1c2e-77b4-4c1d-9a10-000000000000",
      name: "Pat Example",
      email: "pat@example.com",
      address: "1 Main St, Dallas, TX",
      bedrooms: "2",
      bathrooms: "2",
      service: "Fresh Clean",
      frequency: "Biweekly",
      preferredDay: "2027-02-01",
      preferredTime: "Morning (8:00–11:00 AM)",
      estimate: "$122 per visit (founding-member rate)",
    });
    expect(html).toContain("Booking reference");
    expect(html).toContain("AM-3F9A1C2E");
    expect(html).toContain("$122 per visit (founding-member rate)");
    expect(html).toContain("A reminder closer to the date");
    expect(html).not.toContain("3f9a1c2e-77b4-4c1d-9a10-000000000000");
  });
});
