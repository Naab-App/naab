import { api as convexApi } from '@/lib/convex/api';
import type { MutationCallbacks } from '@/lib/convex/data/mutation-callbacks';
import { queries as notificationQueries } from '@/lib/convex/data/notifications/queries';
import type {
  GetNotificationsQueryParams,
  MarkAllNotificationsAsReadResponse,
  MarkNotificationAsReadResponse,
  NotificationsQueryOptions
} from '@/lib/convex/data/notifications/types';
import {
  useMutation as useConvexMutation,
  useConvexMutationRequest
} from '@/lib/convex/hooks';
import { useQuery } from '@tanstack/react-query';

export const hooks = {
  useGetNotifications: (
    params?: GetNotificationsQueryParams,
    options?: NotificationsQueryOptions
  ) => {
    const query = useQuery({
      ...notificationQueries.list(params, options?.enabled)
    });

    return {
      ...query,
      isPending: (options?.enabled ?? true) && query.isPending
    };
  },

  useGetUnreadNotificationsCount: (options?: NotificationsQueryOptions) => {
    const query = useQuery({
      ...notificationQueries.unreadCount(undefined, options?.enabled)
    });

    return {
      ...query,
      isPending: (options?.enabled ?? true) && query.isPending
    };
  },

  useMarkNotificationAsRead: (
    options?: MutationCallbacks<MarkNotificationAsReadResponse, string, void>
  ) => {
    const markAsRead = useConvexMutation(convexApi.notifications.markAsRead);

    return useConvexMutationRequest({
      mutation: (notificationId: string) => markAsRead({ notificationId }),
      ...options
    });
  },

  useMarkAllNotificationsAsRead: (
    options?: MutationCallbacks<
      MarkAllNotificationsAsReadResponse,
      undefined,
      void
    >
  ) => {
    const markAllAsRead = useConvexMutation(
      convexApi.notifications.markAllAsRead
    );

    return useConvexMutationRequest<
      MarkAllNotificationsAsReadResponse,
      Error,
      undefined,
      void
    >({
      mutation: () => markAllAsRead({}),
      ...options
    });
  }
};

export const notifications = hooks;
