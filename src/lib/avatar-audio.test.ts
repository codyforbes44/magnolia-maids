import { describe, expect, it } from "vitest";
import {
  AVATAR_FRAME_BYTES,
  CAPTION_MAX_HOLD_MS,
  PcmFramer,
  avatarWarningDelayMs,
  maggieStatus,
  shouldHoldCaption,
} from "./avatar-audio";

describe("voice frames for the avatar", () => {
  it("hands the avatar 100 ms frames and keeps the remainder for the next chunk", () => {
    const framer = new PcmFramer();
    const chunk = Uint8Array.from({ length: AVATAR_FRAME_BYTES * 2 + 501 }, (_, i) => i % 251);
    const frames = framer.push(chunk);
    expect(frames.map((f) => f.length)).toEqual([AVATAR_FRAME_BYTES, AVATAR_FRAME_BYTES]);
    const next = framer.push(new Uint8Array(AVATAR_FRAME_BYTES - 501));
    expect(next).toHaveLength(1);
    expect(Array.from(next[0]?.slice(0, 501) ?? [])).toEqual(Array.from(chunk.slice(AVATAR_FRAME_BYTES * 2)));
  });
  it("releases the tail of an utterance in whole samples and drops it on interruption", () => {
    const framer = new PcmFramer();
    framer.push(new Uint8Array(7));
    expect(framer.flush()?.length).toBe(6);
    framer.push(new Uint8Array(9));
    framer.reset();
    expect(framer.flush()).toBeNull();
  });
});

describe("caption timing", () => {
  it("holds a caption until the avatar starts speaking", () => {
    expect(shouldHoldCaption({ avatarRoutesVoice: true, avatarSpeaking: false, heldMs: 0 })).toBe(true);
    expect(shouldHoldCaption({ avatarRoutesVoice: true, avatarSpeaking: true, heldMs: 0 })).toBe(false);
  });
  it("never holds a caption past the cap or when there is no avatar", () => {
    expect(shouldHoldCaption({ avatarRoutesVoice: true, avatarSpeaking: false, heldMs: CAPTION_MAX_HOLD_MS })).toBe(false);
    expect(shouldHoldCaption({ avatarRoutesVoice: false, avatarSpeaking: false, heldMs: 0 })).toBe(false);
  });
});

describe("video limit notice", () => {
  it("appears one minute before the 10-minute limit", () => {
    expect(avatarWarningDelayMs()).toBe(9 * 60 * 1000);
  });
});

describe("status under Miya's face", () => {
  const base = { connected: true, connecting: false, speaking: false, voice: true, lastSpeaker: null } as const;
  it("follows what Miya is doing", () => {
    expect(maggieStatus({ ...base, connected: false })).toBe("Ready to help");
    expect(maggieStatus({ ...base, connected: false, connecting: true })).toBe("Connecting…");
    expect(maggieStatus({ ...base, speaking: true, lastSpeaker: "user" })).toBe("Speaking…");
    expect(maggieStatus({ ...base, lastSpeaker: "user" })).toBe("Thinking…");
    expect(maggieStatus({ ...base, lastSpeaker: "agent" })).toBe("Listening");
    expect(maggieStatus({ ...base, voice: false, lastSpeaker: "user" })).toBe("Thinking…");
    expect(maggieStatus({ ...base, voice: false, lastSpeaker: "agent" })).toBe("Ready to help");
    expect(maggieStatus({ ...base, voice: false, lastSpeaker: null })).toBe("Ready to help");
  });
});
