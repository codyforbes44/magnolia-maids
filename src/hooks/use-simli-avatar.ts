import { useCallback, useEffect, useRef, useState } from "react";
import { SimliClient, LogLevel } from "simli-client";
import { supabase } from "@/integrations/supabase/client";

/** How long to wait for the avatar's first video frame before using plain voice. */
const START_TIMEOUT_MS = 12_000;

function base64ToBytes(b64: string): Uint8Array {
  const bin = atob(b64);
  const out = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
  return out;
}

/**
 * Runs Maggie's live Simli avatar. The caller feeds it the agent's spoken audio
 * (16 kHz PCM16) and it plays lip-synced video plus the voice. `videoRef` and
 * `audioRef` must be attached to always-mounted elements; show the picture
 * anywhere by rendering `stream` in another <video>.
 */
export function useSimliAvatar(onEnded: () => void) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const audioRef = useRef<HTMLAudioElement>(null);
  const clientRef = useRef<SimliClient | null>(null);
  const onEndedRef = useRef(onEnded);
  onEndedRef.current = onEnded;
  const [stream, setStream] = useState<MediaStream | null>(null);
  const [muted, setMuted] = useState(false);

  const teardown = useCallback(() => {
    const client = clientRef.current;
    clientRef.current = null;
    setStream(null);
    if (client) void client.stop().catch(() => {});
  }, []);

  /** Returns true once the avatar is on screen; false means "carry on without it". */
  const start = useCallback(async (): Promise<boolean> => {
    const video = videoRef.current;
    const audio = audioRef.current;
    if (!video || !audio || clientRef.current) return false;
    let client: SimliClient | null = null;
    try {
      const { data } = await supabase.auth.getSession();
      const accessToken = data.session?.access_token;
      const res = await fetch("/api/public/simli/session-token", {
        method: "POST",
        headers: accessToken ? { Authorization: `Bearer ${accessToken}` } : {},
      });
      if (!res.ok) return false;
      const body = (await res.json()) as { session_token?: string };
      if (!body.session_token) return false;

      client = new SimliClient(body.session_token, video, audio, null, LogLevel.ERROR);
      const started = client;
      started.on("stop", () => {
        if (clientRef.current !== started) return;
        clientRef.current = null;
        setStream(null);
        onEndedRef.current();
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
      if (!ready || !media) {
        void started.stop().catch(() => {});
        return false;
      }
      audio.muted = false;
      setMuted(false);
      clientRef.current = started;
      setStream(media);
      return true;
    } catch (e) {
      console.error("Live avatar unavailable", e);
      if (client) void client.stop().catch(() => {});
      return false;
    }
  }, []);

  const sendAudio = useCallback((base64Pcm16: string) => {
    try {
      clientRef.current?.sendAudioData(base64ToBytes(base64Pcm16));
    } catch (e) {
      console.error(e);
    }
  }, []);

  /** Drops queued speech when the visitor interrupts. */
  const clear = useCallback(() => {
    try {
      clientRef.current?.ClearBuffer();
    } catch (e) {
      console.error(e);
    }
  }, []);

  const toggleMuted = useCallback(() => {
    setMuted((m) => {
      if (audioRef.current) audioRef.current.muted = !m;
      return !m;
    });
  }, []);

  // End the session if the visitor leaves the page or the chat unmounts.
  useEffect(() => {
    window.addEventListener("pagehide", teardown);
    return () => {
      window.removeEventListener("pagehide", teardown);
      teardown();
    };
  }, [teardown]);

  return { videoRef, audioRef, stream, active: stream !== null, muted, start, stop: teardown, sendAudio, clear, toggleMuted };
}
