import { describe, expect, it } from "vitest";
import { GUEST_AVATAR_DAILY_LIMIT, LIVE_AVATAR_ENABLED, mayStartAvatar } from "./avatar-access";

describe("live avatar access", () => {
  it("keeps Miya's live video disabled until her final face is installed", () => {
    expect(LIVE_AVATAR_ENABLED).toBe(false);
  });
  it("lets signed-in users start regardless of how many sessions they opened", () => {
    expect(mayStartAvatar({ signedIn: true, guestStartsToday: 500 })).toBe(true);
  });
  it("lets a guest start up to the daily allowance", () => {
    expect(mayStartAvatar({ signedIn: false, guestStartsToday: GUEST_AVATAR_DAILY_LIMIT })).toBe(true);
  });
  it("stops a guest once the daily allowance is used up", () => {
    expect(mayStartAvatar({ signedIn: false, guestStartsToday: GUEST_AVATAR_DAILY_LIMIT + 1 })).toBe(false);
  });
});
