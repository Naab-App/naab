import type { ConvexNotification } from '@/lib/convex/api';
import { api as convexApi } from '@/lib/convex/api';
import { useQuery } from '@/lib/convex/convex-react-bindings';

const EMPTY_NOTIFICATIONS: ConvexNotification[] = [];

interface ConvexNotificationsPropsHook {
  limit?: number;
  unreadOnly?: boolean;
}

export function useConvexNotifications(
  props: ConvexNotificationsPropsHook = {}
) {
  const notifications = useQuery(
    convexApi.notifications.listMine,
    props
  );

  return {
    notifications: notifications ?? EMPTY_NOTIFICATIONS,
    isLoading: notifications === undefined
  };
}

export function useConvexUnreadNotificationsCount() {
  const unreadCount = useQuery(
    convexApi.notifications.getUnreadCount,
    {}
  );

  return {
    unreadCount: unreadCount ?? 0,
    isLoading: unreadCount === undefined
  };
}
