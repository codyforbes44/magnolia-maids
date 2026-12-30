import { GUEST_AVATAR_DAILY_LIMIT, mayStartAvatar } from "./avatar-access";

async function sha256(value: string): Promise<string> {
  const buf = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(value));
  return Array.from(new Uint8Array(buf), (b) => b.toString(16).padStart(2, "0")).join("");
}

/**
 * Live-avatar sessions bill the business's Simli account, so guests get a
 * per-visitor daily allowance (keyed by a hash of the caller's IP address)
 * while signed-in users are not limited.
 */
export async function allowAvatarSession(request: Request): Promise<boolean> {
  const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
  const auth = request.headers.get("authorization");
  const token = auth?.startsWith("Bearer ") ? auth.slice(7) : null;
  if (token) {
    const { data } = await supabaseAdmin.auth.getUser(token);
    if (data.user) return mayStartAvatar({ signedIn: true, guestStartsToday: 0 });
  }
  const ip =
    request.headers.get("cf-connecting-ip") ??
    request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ??
    "unknown";
  const key = await sha256(`avatar:${ip}`);
  // Shared daily counter; the key prefix keeps avatar starts apart from map lookups.
  const { data, error } = await supabaseAdmin.rpc("bump_maps_lookup", {
    _key: key,
    _limit: GUEST_AVATAR_DAILY_LIMIT,
  });
  if (error) {
    console.error("[avatar-guard] usage check failed", error.message);
    return false;
  }
  return data === true;
}
