import { notifications as notificationHooks } from '@/lib/convex/data/notifications';
import type { NotificationsQueryOptions } from '@/lib/convex/data/notifications/types';
import { NOTIFICATIONS_POPOVER_LIMIT } from '@/constants/core/notifications-popover';

export function useNotificationsLiveSubscription(
  options?: NotificationsQueryOptions
) {
  const enabled = options?.enabled ?? true;

  notificationHooks.useGetNotifications(
    { limit: NOTIFICATIONS_POPOVER_LIMIT },
    { enabled }
  );
  notificationHooks.useGetUnreadNotificationsCount({ enabled });
}
