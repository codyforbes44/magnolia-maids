import { createFileRoute } from "@tanstack/react-router";
import cover from "@/assets/miya-facebook-cover.png.asset.json";
import coverMobile from "@/assets/miya-facebook-cover-820x312.png.asset.json";
import intro from "@/assets/miya-intro-dallas.png.asset.json";
import template from "@/assets/miya-intro-template.png.asset.json";
import manual from "@/assets/miya-operations-manual.pdf.asset.json";

const replacements: Record<string, string> = {
  "astro-maids-facebook-cover-maggie-dallas.png": cover.url,
  "astro-maids-facebook-cover-maggie-dallas-820x312.png": coverMobile.url,
  "astro-maids-maggie-intro-dallas.png": intro.url,
  "astro-maids-maggie-intro-template.png": template.url,
  "astro-maids-operations-manual.pdf": manual.url,
};

export const Route = createFileRoute("/docs/$")({
  server: {
    handlers: {
      GET: ({ params }) => {
        const url = replacements[params._splat ?? ""];
        return url
          ? new Response(null, { status: 302, headers: { Location: url } })
          : new Response("Document not found", { status: 404 });
      },
    },
  },
});
