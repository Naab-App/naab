import { api as convexApi } from '@/lib/convex/api';
import { NOTIFICATIONS_POPOVER_LIMIT } from '@/constants/core/notifications-popover';
import { convexQueryOptions } from '@/lib/convex/query-options';

export function buildGlobalAppWarmupQuerySpecs() {
  return [
    convexQueryOptions(convexApi.notifications.listMine, {
      limit: NOTIFICATIONS_POPOVER_LIMIT
    }),
    convexQueryOptions(convexApi.notifications.getUnreadCount, {})
  ];
}
