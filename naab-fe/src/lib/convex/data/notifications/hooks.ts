import { api as convexApi } from '@/lib/convex/api';
import { invalidateConvexQueriesForFunctionNames } from '@/lib/convex/cache-updates';
import type { MutationCallbacks } from '@/lib/convex/data/mutation-callbacks';
import {
  applyOptimisticAllNotificationsRead,
  applyOptimisticNotificationRead
} from '@/lib/convex/data/notifications/optimistics';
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
import {
  type QueryClient,
  useQuery,
  useQueryClient
} from '@tanstack/react-query';
import { getFunctionName } from 'convex/server';

const NOTIFICATION_CONVEX_QUERY_NAMES = new Set([
  getFunctionName(convexApi.notifications.listMine),
  getFunctionName(convexApi.notifications.getUnreadCount)
]);

function invalidateNotificationConvexQueries(
  queryClient: QueryClient
): Promise<void> {
  return invalidateConvexQueriesForFunctionNames(
    queryClient,
    NOTIFICATION_CONVEX_QUERY_NAMES
  );
}

function refreshNotificationQueriesInBackground(queryClient: QueryClient) {
  void invalidateNotificationConvexQueries(queryClient);
}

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
    const queryClient = useQueryClient();
    const markAsRead = useConvexMutation(convexApi.notifications.markAsRead);

    return useConvexMutationRequest({
      mutation: async (notificationId: string) => {
        const optimisticRead = applyOptimisticNotificationRead(
          queryClient,
          notificationId
        );

        try {
          return await markAsRead({ notificationId });
        } catch (error) {
          optimisticRead.rollback();
          refreshNotificationQueriesInBackground(queryClient);

          throw error;
        }
      },
      ...options,
      onSuccess: async (data, variables, context) => {
        refreshNotificationQueriesInBackground(queryClient);
        await options?.onSuccess?.(data, variables, context);
      }
    });
  },

  useMarkAllNotificationsAsRead: (
    options?: MutationCallbacks<
      MarkAllNotificationsAsReadResponse,
      undefined,
      void
    >
  ) => {
    const queryClient = useQueryClient();
    const markAllAsRead = useConvexMutation(
      convexApi.notifications.markAllAsRead
    );

    return useConvexMutationRequest<
      MarkAllNotificationsAsReadResponse,
      Error,
      undefined,
      void
    >({
      mutation: async () => {
        const optimisticRead = applyOptimisticAllNotificationsRead(queryClient);

        try {
          return await markAllAsRead({});
        } catch (error) {
          optimisticRead.rollback();
          refreshNotificationQueriesInBackground(queryClient);

          throw error;
        }
      },
      ...options,
      onSuccess: async (data, variables, context) => {
        refreshNotificationQueriesInBackground(queryClient);
        await options?.onSuccess?.(data, variables, context);
      }
    });
  }
};

export const notifications = hooks;
