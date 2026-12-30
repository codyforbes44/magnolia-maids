import { useCallback, useEffect, useRef, useState } from "react";
import { SimliClient, LogLevel } from "simli-client";
import { supabase } from "@/integrations/supabase/client";
import { PcmFramer } from "@/lib/avatar-audio";

/** How long to wait for the avatar's first video frame before using plain voice. */
const START_TIMEOUT_MS = 8_000;
/** Pause after the last voice chunk before the unfinished tail is sent on. */
const TAIL_FLUSH_MS = 120;

export type AvatarPhase = "off" | "connecting" | "live";

function base64ToBytes(b64: string): Uint8Array {
  const bin = atob(b64);
  const out = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
  return out;
}

/** Plays speech the avatar never got to say, so a failed start doesn't swallow it. */
function playPcm16(frames: Uint8Array[]) {
  try {
    const total = frames.reduce((n, f) => n + f.length, 0);
    const samples = Math.floor(total / 2);
    if (samples === 0) return;
    const joined = new Uint8Array(total);
    let offset = 0;
    for (const f of frames) {
      joined.set(f, offset);
      offset += f.length;
    }
    const view = new DataView(joined.buffer);
    const ctx = new AudioContext();
    const buffer = ctx.createBuffer(1, samples, 16000);
    const channel = buffer.getChannelData(0);
    for (let i = 0; i < samples; i++) channel[i] = view.getInt16(i * 2, true) / 32768;
    const source = ctx.createBufferSource();
    source.buffer = buffer;
    source.connect(ctx.destination);
    source.onended = () => void ctx.close();
    source.start();
  } catch (e) {
    console.error(e);
  }
}

/**
 * Runs Maggie's live Simli avatar. The caller feeds it the agent's spoken audio
 * (16 kHz PCM16) and it plays lip-synced video plus the voice. `videoRef` and
 * `audioRef` must be attached to always-mounted elements; show the picture
 * anywhere by rendering `stream` in another <video>.
 */
export function useSimliAvatar(handlers: { onEnded: () => void; onSpeakingChange?: (speaking: boolean) => void }) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const audioRef = useRef<HTMLAudioElement>(null);
  const clientRef = useRef<SimliClient | null>(null);
  const handlersRef = useRef(handlers);
  handlersRef.current = handlers;

  const phaseRef = useRef<AvatarPhase>("off");
  /** While connecting: keep the voice for the avatar instead of letting it play directly. */
  const bufferingRef = useRef(false);
  const pendingRef = useRef<Uint8Array[]>([]);
  const framerRef = useRef(new PcmFramer());
  const tailTimerRef = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const speakingRef = useRef(false);
  /** Bumped on every start and stop so a superseded start can tell it is stale. */
  const runRef = useRef(0);

  const [phase, setPhaseState] = useState<AvatarPhase>("off");
  const [stream, setStream] = useState<MediaStream | null>(null);
  const [speaking, setSpeakingState] = useState(false);
  const [videoSize, setVideoSize] = useState<{ width: number; height: number } | null>(null);
  const [muted, setMuted] = useState(false);

  const setPhase = useCallback((next: AvatarPhase) => {
    phaseRef.current = next;
    setPhaseState(next);
  }, []);

  const setSpeaking = useCallback((next: boolean) => {
    if (speakingRef.current === next) return;
    speakingRef.current = next;
    setSpeakingState(next);
    handlersRef.current.onSpeakingChange?.(next);
  }, []);

  const resetAudio = useCallback(() => {
    clearTimeout(tailTimerRef.current);
    framerRef.current.reset();
    pendingRef.current = [];
  }, []);

  const teardown = useCallback(() => {
    runRef.current++;
    const client = clientRef.current;
    clientRef.current = null;
    bufferingRef.current = false;
    resetAudio();
    setStream(null);
    setVideoSize(null);
    setSpeaking(false);
    setPhase("off");
    if (client) void client.stop().catch(() => {});
  }, [resetAudio, setPhase, setSpeaking]);

  const dispatch = useCallback((frames: Uint8Array[]) => {
    if (frames.length === 0) return;
    if (phaseRef.current === "live") {
      try {
        for (const frame of frames) clientRef.current?.sendAudioData(frame);
      } catch (e) {
        console.error(e);
      }
    } else if (phaseRef.current === "connecting" && bufferingRef.current) {
      pendingRef.current.push(...frames);
    }
  }, []);

  /**
   * Returns true once the avatar is on screen; false means "carry on without it".
   * With `buffer`, speech that arrives while connecting waits for the avatar
   * (the caller keeps the direct voice silent); without it, the direct voice
   * keeps playing until the avatar takes over.
   */
  const start = useCallback(
    async ({ buffer }: { buffer: boolean }): Promise<boolean> => {
      const video = videoRef.current;
      const audio = audioRef.current;
      if (!video || !audio || phaseRef.current !== "off") return false;
      const run = ++runRef.current;
      const stale = () => run !== runRef.current;
      bufferingRef.current = buffer;
      resetAudio();
      setPhase("connecting");
      let client: SimliClient | null = null;
      const fail = () => {
        if (client) void client.stop().catch(() => {});
        if (stale()) return false;
        // Say what the avatar never got to say, then carry on by voice.
        const missed = pendingRef.current;
        bufferingRef.current = false;
        resetAudio();
        setPhase("off");
        playPcm16(missed);
        return false;
      };
      try {
        const { data } = await supabase.auth.getSession();
        const accessToken = data.session?.access_token;
        const res = await fetch("/api/public/simli/session-token", {
          method: "POST",
          headers: accessToken ? { Authorization: `Bearer ${accessToken}` } : {},
        });
        if (!res.ok || stale()) return fail();
        const body = (await res.json()) as { session_token?: string };
        if (!body.session_token || stale()) return fail();

        client = new SimliClient(body.session_token, video, audio, null, LogLevel.ERROR);
        const started = client;
        const ended = () => {
          if (clientRef.current !== started) return;
          teardown();
          handlersRef.current.onEnded();
        };
        started.on("stop", ended);
        started.on("error", (detail) => {
          console.error("Live avatar error", detail);
          ended();
        });
        started.on("speaking", () => {
          if (clientRef.current === started) setSpeaking(true);
        });
        started.on("silent", () => {
          if (clientRef.current === started) setSpeaking(false);
        });
        started.on("video_info", (info) => {
          try {
            const meta = (JSON.parse(info) as { video_metadata?: { width?: number; height?: number } }).video_metadata;
            if (meta?.width && meta.height && !stale()) setVideoSize({ width: meta.width, height: meta.height });
          } catch {
            // framing falls back to the stage's own shape
          }
        });
        let timer: ReturnType<typeof setTimeout> | undefined;
        const ready = await Promise.race([
          started.start().then(() => true),
          new Promise<boolean>((resolve) => {
            timer = setTimeout(() => resolve(false), START_TIMEOUT_MS);
          }),
        ]);
        clearTimeout(timer);
        const media = video.srcObject instanceof MediaStream ? video.srcObject : null;
        if (!ready || !media || stale()) return fail();

        audio.muted = false;
        setMuted(false);
        clientRef.current = started;
        setStream(media);
        setPhase("live");
        bufferingRef.current = false;
        const queued = pendingRef.current;
        pendingRef.current = [];
        dispatch(queued);
        return true;
      } catch (e) {
        console.error("Live avatar unavailable", e);
        return fail();
      }
    },
    [dispatch, resetAudio, setPhase, setSpeaking, teardown],
  );

  const sendAudio = useCallback(
    (base64Pcm16: string) => {
      if (phaseRef.current === "off") return;
      dispatch(framerRef.current.push(base64ToBytes(base64Pcm16)));
      clearTimeout(tailTimerRef.current);
      tailTimerRef.current = setTimeout(() => {
        const tail = framerRef.current.flush();
        if (tail) dispatch([tail]);
      }, TAIL_FLUSH_MS);
    },
    [dispatch],
  );

  /** Drops queued speech when the visitor interrupts. */
  const clear = useCallback(() => {
    resetAudio();
    try {
      clientRef.current?.ClearBuffer();
    } catch (e) {
      console.error(e);
    }
  }, [resetAudio]);

  const toggleMuted = useCallback(() => {
    setMuted((m) => {
      if (audioRef.current) audioRef.current.muted = !m;
      return !m;
    });
  }, []);

  /** True while Maggie's voice should come from the avatar rather than directly. */
  const routesVoice = useCallback(
    () => phaseRef.current === "live" || (phaseRef.current === "connecting" && bufferingRef.current),
    [],
  );
  const isSpeaking = useCallback(() => speakingRef.current, []);

  // End the session if the visitor leaves the page or the chat unmounts.
  useEffect(() => {
    window.addEventListener("pagehide", teardown);
    return () => {
      window.removeEventListener("pagehide", teardown);
      teardown();
    };
  }, [teardown]);

  return {
    videoRef, audioRef, stream, phase, active: phase === "live", speaking, videoSize, muted,
    start, stop: teardown, sendAudio, clear, toggleMuted, routesVoice, isSpeaking,
  };
}
