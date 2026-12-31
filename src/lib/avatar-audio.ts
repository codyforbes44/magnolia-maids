import { AVATAR_MAX_SESSION_SECONDS } from "./avatar-access";

/** Size of each piece of Miya's voice handed to the avatar: 100 ms of 16 kHz PCM16. */
export const AVATAR_FRAME_BYTES = 3200;
/** Longest a caption waits for the avatar to start saying it. */
export const CAPTION_MAX_HOLD_MS = 2500;
/** How long before the video limit the visitor is told it is about to end. */
export const AVATAR_ENDING_WARNING_SECONDS = 60;

/**
 * Cuts the voice stream into evenly sized frames so the avatar's lips start
 * moving sooner and stay level with the sound. Bytes that don't fill a frame
 * wait for the next chunk, which also keeps 16-bit samples whole.
 */
export class PcmFramer {
  private rest = new Uint8Array(0);

  push(chunk: Uint8Array): Uint8Array[] {
    const joined = new Uint8Array(this.rest.length + chunk.length);
    joined.set(this.rest, 0);
    joined.set(chunk, this.rest.length);
    const frames: Uint8Array[] = [];
    let offset = 0;
    while (joined.length - offset >= AVATAR_FRAME_BYTES) {
      frames.push(joined.slice(offset, offset + AVATAR_FRAME_BYTES));
      offset += AVATAR_FRAME_BYTES;
    }
    this.rest = joined.slice(offset);
    return frames;
  }

  /** The unfinished tail of an utterance, trimmed to whole samples. */
  flush(): Uint8Array | null {
    const whole = this.rest.length - (this.rest.length % 2);
    if (whole === 0) return null;
    const tail = this.rest.slice(0, whole);
    this.rest = this.rest.slice(whole);
    return tail;
  }

  reset() {
    this.rest = new Uint8Array(0);
  }
}

/** A caption waits until the avatar actually starts speaking, but never longer than the cap. */
export function shouldHoldCaption(input: { avatarRoutesVoice: boolean; avatarSpeaking: boolean; heldMs: number }): boolean {
  return input.avatarRoutesVoice && !input.avatarSpeaking && input.heldMs < CAPTION_MAX_HOLD_MS;
}

/** Milliseconds into a video conversation at which the "about to end" notice appears. */
export function avatarWarningDelayMs(): number {
  return (AVATAR_MAX_SESSION_SECONDS - AVATAR_ENDING_WARNING_SECONDS) * 1000;
}

export type MaggieStatus = "Ready to help" | "Connecting…" | "Listening" | "Thinking…" | "Speaking…";

/** The status shown under Miya's face. */
export function maggieStatus(input: {
  connected: boolean;
  connecting: boolean;
  speaking: boolean;
  voice: boolean;
  lastSpeaker: "agent" | "user" | null;
}): MaggieStatus {
  if (!input.connected) return input.connecting ? "Connecting…" : "Ready to help";
  if (input.speaking) return "Speaking…";
  if (input.lastSpeaker === "user") return "Thinking…";
  // Only a live microphone is "listening"; typed chat is simply ready once a reply lands.
  return input.voice ? "Listening" : "Ready to help";
}
