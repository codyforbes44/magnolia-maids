import { useEffect, useRef, useState } from "react";

/**
 * Maggie's video stage: her portrait while the live avatar connects, fading
 * into the live picture on its first frame. Sound comes from the session's own
 * audio element, so this video stays muted.
 */
export function MaggieAvatar({
  stream,
  poster,
  position = "object-[50%_40%]",
}: {
  stream: MediaStream | null;
  poster: string;
  /** Tailwind object-position class that keeps Maggie's face in view when the stage crops. */
  position?: string;
}) {
  const ref = useRef<HTMLVideoElement>(null);
  const [playing, setPlaying] = useState(false);
  /** Mounted onto an already-live picture (e.g. going fullscreen): no portrait flash. */
  const liveAtMount = useRef(stream !== null);
  useEffect(() => {
    const el = ref.current;
    if (!el || !stream) {
      setPlaying(false);
      return;
    }
    el.srcObject = stream;
    void el.play().catch(() => {});
    return () => {
      el.srcObject = null;
      setPlaying(false);
    };
  }, [stream]);
  return (
    <>
      {!liveAtMount.current && <img
        src={poster}
        alt=""
        decoding="async"
        className={`absolute inset-0 h-full w-full object-cover object-[50%_18%] transition-opacity duration-500 ${playing ? "opacity-0" : "opacity-100"}`}
      />}
      <video
        ref={ref}
        autoPlay
        playsInline
        muted
        onPlaying={() => setPlaying(true)}
        onTimeUpdate={() => setPlaying(true)}
        aria-label="Maggie, Astro Maids' AI assistant, live on video"
        className={`absolute inset-0 h-full w-full object-cover ${position} transition-opacity ${liveAtMount.current ? "duration-150" : "duration-500"} ${playing ? "opacity-100" : "opacity-0"}`}
      />
    </>
  );
}
