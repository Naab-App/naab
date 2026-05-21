export const HOUR_MS = 60 * 60 * 1000;

export function floorTimestampToIntervalMs(
  nowMs: number = Date.now(),
  intervalMs: number = HOUR_MS
): number {
  return Math.floor(nowMs / intervalMs) * intervalMs;
}
