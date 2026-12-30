import { createFileRoute } from "@tanstack/react-router";
import { AVATAR_MAX_IDLE_SECONDS, AVATAR_MAX_SESSION_SECONDS, LIVE_AVATAR_ENABLED } from "@/lib/avatar-access";

const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { "Content-Type": "application/json", "Cache-Control": "no-store" },
  });

/**
 * Hands the browser a short-lived Simli session token so Miya's live avatar
 * can appear. The Simli key stays on the server; sessions are capped in length
 * and guests are limited per day. Any failure lets the chat fall back to
 * regular voice.
 */
export const Route = createFileRoute("/api/public/simli/session-token")({
  server: {
    handlers: {
      POST: async ({ request }) => {
        if (!LIVE_AVATAR_ENABLED) return json({ error: "Live video is switched off" }, 503);
        const apiKey = process.env["SIMLI_API_KEY"];
        const faceId = process.env["SIMLI_FACE_ID"]?.trim();
        if (!apiKey || !faceId) return json({ error: "Avatar is not set up" }, 503);

        const { allowAvatarSession } = await import("@/lib/avatar-guard.server");
        if (!(await allowAvatarSession(request))) {
          return json({ error: "Daily avatar limit reached" }, 429);
        }

        const res = await fetch("https://api.simli.ai/compose/token", {
          method: "POST",
          headers: { "Content-Type": "application/json", "x-simli-api-key": apiKey },
          body: JSON.stringify({
            faceId,
            maxSessionLength: AVATAR_MAX_SESSION_SECONDS,
            maxIdleTime: AVATAR_MAX_IDLE_SECONDS,
            // Keep her face alive between sentences, and stream a sharp square picture.
            handleSilence: true,
            streaming_width: 768,
            streaming_height: 768,
          }),
        });
        if (!res.ok) {
          const body = await res.text().catch(() => "");
          console.error(`Simli token request failed [${res.status}]: ${body}`);
          return json({ error: "Avatar is unavailable right now" }, 502);
        }
        const data = (await res.json()) as { session_token?: string; warnings?: string[] };
        if (data.warnings?.length) console.warn(`Simli token warnings: ${data.warnings.join("; ")}`);
        if (!data.session_token) return json({ error: "Avatar is unavailable right now" }, 502);
        return json({ session_token: data.session_token });
      },
    },
  },
});
