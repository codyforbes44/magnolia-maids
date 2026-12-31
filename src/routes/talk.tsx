import { Suspense, lazy } from "react";
import { ClientOnly, createFileRoute, Link } from "@tanstack/react-router";
import { DEFAULT_MAGGIE_IMAGES } from "@/lib/maggie-images";

const AstroChatWidget = lazy(() =>
  import("@/components/AstroChatWidget").then((m) => ({ default: m.AstroChatWidget })),
);

const TITLE = "Talk to Miya — Astro Maids Dallas Home Cleaning";
const DESCRIPTION =
  "Meet Miya, the Astro Maids assistant. Talk by live video, voice or text and get your Dallas home cleaning price in under a minute.";

export const Route = createFileRoute("/talk")({
  component: TalkPage,
  head: () => ({
    meta: [
      { title: TITLE },
      { name: "description", content: DESCRIPTION },
      { property: "og:title", content: TITLE },
      { property: "og:description", content: DESCRIPTION },
      { property: "og:type", content: "website" },
      { property: "og:url", content: "https://astromaids.com/talk" },
      { property: "og:image", content: "https://astromaids.com/og-astro-maids.jpg" },
      { name: "twitter:card", content: "summary_large_image" },
      { name: "twitter:image", content: "https://astromaids.com/og-astro-maids.jpg" },
    ],
    links: [{ rel: "canonical", href: "https://astromaids.com/talk" }],
  }),
});

/** What shows for the moment before Miya's window loads, and to search engines. */
function Shell() {
  return (
    <main className="flex min-h-dvh flex-col bg-brand-navy text-primary-foreground md:flex-row">
      <img
        src={DEFAULT_MAGGIE_IMAGES.portrait}
        alt="Miya, your Astro Maids neighbor"
        width={768}
        height={768}
        fetchPriority="high"
        className="h-[45dvh] w-full object-cover object-[50%_40%] md:h-dvh md:w-1/2"
      />
      <div className="flex flex-1 flex-col justify-center gap-4 p-6 sm:p-10">
        <h1 className="font-display text-3xl font-bold sm:text-5xl">Talk to Miya</h1>
        <p className="text-base opacity-90 sm:text-lg">
          Your Astro Maids neighbor. Get your price in under a minute — by live video, voice or text.
        </p>
        <p className="text-sm opacity-80">Miya is an AI assistant for Astro Maids.</p>
        <div className="flex flex-wrap gap-3">
          <Link to="/booking" className="inline-flex min-h-12 items-center rounded-full bg-accent px-6 font-bold text-accent-foreground">
            Book now
          </Link>
          <a href="tel:+12149786445" className="inline-flex min-h-12 items-center rounded-full border border-white/40 px-6 font-bold">
            (214) 978-6445
          </a>
        </div>
      </div>
    </main>
  );
}

function TalkPage() {
  return (
    <>
      <Shell />
      <ClientOnly>
        <Suspense fallback={null}>
          <AstroChatWidget variant="page" />
        </Suspense>
      </ClientOnly>
    </>
  );
}
