import type { ConvexNotification } from '@/lib/convex/api';
import { api as convexApi } from '@/lib/convex/api';
import { useConvexAuthedQuerySkip } from '@/lib/convex/use-authed-query-skip';
import { useQuery } from 'convex/react';

const EMPTY_NOTIFICATIONS: ConvexNotification[] = [];

interface UseConvexNotificationsOptions {
  limit?: number;
  unreadOnly?: boolean;
}

export function useConvexNotifications(
  options: UseConvexNotificationsOptions = {}
) {
  const convexAuthedQuerySkip = useConvexAuthedQuerySkip();
  const notifications = useQuery(
    convexApi.notifications.listMine,
    convexAuthedQuerySkip ? 'skip' : options
  );

  return {
    notifications: notifications ?? EMPTY_NOTIFICATIONS,
    isLoading: notifications === undefined
  };
}

export function useConvexUnreadNotificationsCount() {
  const convexAuthedQuerySkip = useConvexAuthedQuerySkip();
  const unreadCount = useQuery(
    convexApi.notifications.getUnreadCount,
    convexAuthedQuerySkip ? 'skip' : {}
  );

  return {
    unreadCount: unreadCount ?? 0,
    isLoading: unreadCount === undefined
  };
}
