import { floorTimestampToIntervalMs } from '@/utils/common/floor-timestamp-to-interval';

export function getAdminUsersReferenceTimestampMs(
  nowMs: number = Date.now()
): number {
  return floorTimestampToIntervalMs(nowMs);
}
