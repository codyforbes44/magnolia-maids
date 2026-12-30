/**
 * Live Simli video is switched off until Miya's new face ID is supplied.
 * Chat and voice stay on with her portrait.
 */
export const LIVE_AVATAR_ENABLED = false;

/** Daily number of live-avatar conversations a visitor who is not signed in may start. */
export const GUEST_AVATAR_DAILY_LIMIT = 8;
/** Longest a single avatar session may run, in seconds. */
export const AVATAR_MAX_SESSION_SECONDS = 600;
/** Avatar session ends after this many seconds without speech. */
export const AVATAR_MAX_IDLE_SECONDS = 120;

/**
 * Signed-in users may always start the live avatar; guests only while they are
 * within today's allowance. Anything else falls back to regular voice chat.
 */
export function mayStartAvatar(input: { signedIn: boolean; guestStartsToday: number }): boolean {
  if (input.signedIn) return true;
  return input.guestStartsToday <= GUEST_AVATAR_DAILY_LIMIT;
}
