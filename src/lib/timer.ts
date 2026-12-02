/** Work timer rules: time only counts while switched on; 15 min without activity stops it. */
export const IDLE_LIMIT_MS = 15 * 60 * 1000;

/** True when the user has been inactive for the full idle limit. */
export function isIdle(now: number, lastActivity: number): boolean {
  return now - lastActivity >= IDLE_LIMIT_MS;
}

/** Seconds of active work: from start until now, but never past the last activity when idle. */
export function activeSeconds(start: number, now: number, lastActivity: number): number {
  const end = isIdle(now, lastActivity) ? lastActivity : now;
  return Math.max(0, Math.floor((end - start) / 1000));
}

export function fmtDuration(totalSeconds: number): string {
  const s = Math.max(0, Math.floor(totalSeconds));
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  const sec = s % 60;
  return [h, m, sec].map((n) => String(n).padStart(2, "0")).join(":");
}
