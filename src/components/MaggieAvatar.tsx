import { useEffect, useRef } from "react";

/** Shows Maggie's live avatar picture. Sound comes from the session's own audio element. */
export function MaggieAvatar({ stream, className = "" }: { stream: MediaStream; className?: string }) {
  const ref = useRef<HTMLVideoElement>(null);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    el.srcObject = stream;
    void el.play().catch(() => {});
    return () => {
      el.srcObject = null;
    };
  }, [stream]);
  return (
    <video
      ref={ref}
      autoPlay
      playsInline
      muted
      aria-label="Maggie, Astro Maids' AI assistant, live on video"
      className={className}
    />
  );
}
