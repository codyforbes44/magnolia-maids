import { Suspense, lazy, useEffect, useState } from "react";
import {MessageCircle,X} from "lucide-react";
import { useMaggieImages } from "@/lib/maggie-images";

/**
 * Lightweight launcher. The full conversational widget (and the ~800 KB
 * ElevenLabs SDK it pulls in) is only downloaded once the visitor engages,
 * keeping the initial page bundle small.
 */
const AstroChatWidget = lazy(() =>
  import("./AstroChatWidget").then((m) => ({ default: m.AstroChatWidget })),
);

export function ChatLauncher() {
  const maggie = useMaggieImages();
  const [loaded, setLoaded] = useState(false);
  /** Phones open Miya in the full window; larger screens get the corner panel. */
  const [fullWindow, setFullWindow] = useState(false);
  const openMiya = () => {
    setFullWindow(window.matchMedia("(max-width: 767px)").matches);
    setLoaded(true);
  };
  const [showNudge, setShowNudge] = useState(false);
  const [dismissed, setDismissed] = useState(false);

  useEffect(() => {
    if (loaded || dismissed) return;
    const t = setTimeout(() => setShowNudge(true), 6000);
    return () => clearTimeout(t);
  }, [loaded, dismissed]);

  if (loaded) {
    return (
      <Suspense fallback={null}>
        <AstroChatWidget initialOpen initialExpanded={fullWindow} />
      </Suspense>
    );
  }

  const prefetch = () => void import("./AstroChatWidget");

  return (
    <>
      {showNudge && (
        <div className="fixed bottom-40 md:bottom-24 right-4 md:right-5 z-50 max-w-[240px] sm:max-w-[260px] animate-in fade-in slide-in-from-bottom-2">
          <div className="relative rounded-2xl bg-card shadow-2xl ring-1 ring-primary/10 p-4">
            <button
              aria-label="Dismiss chat invitation"
              onClick={() => { setShowNudge(false); setDismissed(true); }}
              className="absolute top-2 right-2 text-muted-foreground hover:text-muted-foreground"
            >
              <X className="h-4 w-4" />
            </button>
            <div className="flex items-start gap-3">
              <img src={maggie.avatar} srcSet={maggie.avatarSrcSet} sizes="40px" alt="Miya, your Astro Maids neighbor" width={40} height={40} loading="lazy" decoding="async" className="h-10 w-10 shrink-0 rounded-full" />
              <div>
                <p className="text-sm font-semibold text-brand">Hi, neighbor! 🤍</p>
                <p className="mt-1 text-xs text-muted-foreground">
                  I’m Miya — talk with me by voice or type your question about pricing, Airbnb turnovers, or booking!
                </p>
                <button
                  onClick={openMiya}
                  onMouseEnter={prefetch}
                  className="mt-2 min-h-11 rounded-full bg-accent px-3 py-1.5 text-xs font-bold text-primary-foreground hover:opacity-90"
                >
                  Talk with Miya
                </button>
              </div>
            </div>
            <div className="absolute -bottom-2 right-8 h-4 w-4 rotate-45 bg-card ring-1 ring-primary/10" />
          </div>
        </div>
      )}

      <button
        onClick={openMiya}
        onMouseEnter={prefetch}
        onFocus={prefetch}
        aria-label="Chat with Miya, your Astro Maids neighbor"
        className="fixed bottom-[92px] md:bottom-5 right-4 md:right-5 z-50 flex h-12 w-12 md:h-14 md:w-14 items-center justify-center rounded-full bg-brand-band text-primary-foreground shadow-2xl ring-4 ring-card/60 hover:scale-105 transition-transform"
      >
        <MessageCircle className="h-5 w-5 md:h-6 md:w-6" />
        <span className="absolute -top-1 -right-1 flex h-4 w-4">
          <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-accent opacity-75" />
          <span className="relative inline-flex rounded-full h-4 w-4 bg-accent" />
        </span>
      </button>
    </>
  );
}
