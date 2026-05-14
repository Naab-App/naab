const ADMIN_USERS_REFERENCE_INTERVAL_MS = 60 * 60 * 1000;

export function getAdminUsersReferenceTimestampMs(
  nowMs: number = Date.now()
): number {
  return (
    Math.floor(nowMs / ADMIN_USERS_REFERENCE_INTERVAL_MS) *
    ADMIN_USERS_REFERENCE_INTERVAL_MS
  );
}
