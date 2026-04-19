import type { ConvexNotification } from '@/lib/convex/api';
import { api as convexApi } from '@/lib/convex/api';
import { useQuery as useConvexQuery } from 'convex/react';

const EMPTY_NOTIFICATIONS: ConvexNotification[] = [];

interface UseConvexNotificationsOptions {
  limit?: number;
  unreadOnly?: boolean;
}

export function useConvexNotifications(
  options: UseConvexNotificationsOptions = {}
) {
  const notifications = useConvexQuery(
    convexApi.notifications.listMine,
    options
  );

  return {
    notifications: notifications ?? EMPTY_NOTIFICATIONS,
    isLoading: notifications === undefined
  };
}

export function useConvexUnreadNotificationsCount() {
  const unreadCount = useConvexQuery(
    convexApi.notifications.getUnreadCount,
    {}
  );

  return {
    unreadCount: unreadCount ?? 0,
    isLoading: unreadCount === undefined
  };
}
