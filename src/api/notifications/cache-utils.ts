import type { QueryClient } from '@tanstack/react-query';

import { notificationsKeys } from './keys';
import type {
  NotificationListResponse,
  NotificationResponse,
  UnreadCountResponse
} from './types';

export interface NotificationOptimisticContext {
  previousLists: Map<string, NotificationListResponse>;
  previousUnreadCount: UnreadCountResponse | undefined;
}

/**
 * Saves all list queries matching the notifications lists key to a Map for rollback.
 * Must be called BEFORE any mutations to capture the original state.
 */
function saveAllListQueries(
  queryClient: QueryClient
): Map<string, NotificationListResponse> {
  const allListQueries = queryClient.getQueriesData<NotificationListResponse>({
    queryKey: notificationsKeys.lists()
  });

  return new Map(
    allListQueries
      .filter(([, data]) => data !== undefined)
      .map(([key, data]) => [
        JSON.stringify(key),
        data as NotificationListResponse
      ])
  );
}

/**
 * Restores all list queries from a previously saved Map.
 * Used for rollback on error.
 */
function restoreAllListQueries(
  queryClient: QueryClient,
  previousLists: Map<string, NotificationListResponse>
): void {
  for (const [keyStr, data] of previousLists) {
    const key = JSON.parse(keyStr) as readonly unknown[];
    queryClient.setQueryData(key, data);
  }
}

export async function onMutateMarkAsRead(
  queryClient: QueryClient,
  notificationId: string
): Promise<NotificationOptimisticContext> {
  await queryClient.cancelQueries({ queryKey: notificationsKeys.lists() });
  await queryClient.cancelQueries({
    queryKey: notificationsKeys.unreadCount()
  });

  const previousLists = saveAllListQueries(queryClient);
  const previousUnreadCount = queryClient.getQueryData<UnreadCountResponse>(
    notificationsKeys.unreadCount()
  );

  queryClient.setQueriesData<NotificationListResponse>(
    { queryKey: notificationsKeys.lists() },
    (old) => {
      if (!old) return old;
      return {
        ...old,
        data: old.data.map((n) =>
          n.id === notificationId ? { ...n, isRead: true } : n
        )
      };
    }
  );

  queryClient.setQueryData<UnreadCountResponse>(
    notificationsKeys.unreadCount(),
    (old) => {
      if (!old) return old;
      return { count: Math.max(0, old.count - 1) };
    }
  );

  return { previousLists, previousUnreadCount };
}

export async function onMutateMarkAllAsRead(
  queryClient: QueryClient
): Promise<NotificationOptimisticContext> {
  await queryClient.cancelQueries({ queryKey: notificationsKeys.lists() });
  await queryClient.cancelQueries({
    queryKey: notificationsKeys.unreadCount()
  });

  const previousLists = saveAllListQueries(queryClient);
  const previousUnreadCount = queryClient.getQueryData<UnreadCountResponse>(
    notificationsKeys.unreadCount()
  );

  queryClient.setQueriesData<NotificationListResponse>(
    { queryKey: notificationsKeys.lists() },
    (old) => {
      if (!old) return old;
      return {
        ...old,
        data: old.data.map((n) => ({ ...n, isRead: true }))
      };
    }
  );

  queryClient.setQueryData<UnreadCountResponse>(
    notificationsKeys.unreadCount(),
    { count: 0 }
  );

  return { previousLists, previousUnreadCount };
}

export function onErrorNotification(
  queryClient: QueryClient,
  context: NotificationOptimisticContext | undefined
): void {
  if (context?.previousLists) {
    restoreAllListQueries(queryClient, context.previousLists);
  }
  if (context?.previousUnreadCount !== undefined) {
    queryClient.setQueryData(
      notificationsKeys.unreadCount(),
      context.previousUnreadCount
    );
  }
}

export function onSettledNotification(queryClient: QueryClient): void {
  queryClient.invalidateQueries({ queryKey: notificationsKeys.lists() });
  queryClient.invalidateQueries({ queryKey: notificationsKeys.unreadCount() });
}

export function refetchNotifications(queryClient: QueryClient): void {
  queryClient.refetchQueries({ queryKey: notificationsKeys.lists() });
  queryClient.refetchQueries({ queryKey: notificationsKeys.unreadCount() });
}

export function addNotificationToCache(
  queryClient: QueryClient,
  notification: NotificationResponse
): void {
  queryClient.setQueriesData<NotificationListResponse>(
    { queryKey: notificationsKeys.lists() },
    (old) => {
      if (!old) return old;
      return {
        ...old,
        data: [notification, ...old.data],
        meta: {
          ...old.meta,
          total: old.meta.total + 1
        }
      };
    }
  );

  queryClient.setQueryData<UnreadCountResponse>(
    notificationsKeys.unreadCount(),
    (old) => {
      if (!old) return { count: 1 };
      return { count: old.count + 1 };
    }
  );
}

export function markNotificationAsReadInCache(
  queryClient: QueryClient,
  notificationId: string
): void {
  queryClient.setQueriesData<NotificationListResponse>(
    { queryKey: notificationsKeys.lists() },
    (old) => {
      if (!old) return old;
      return {
        ...old,
        data: old.data.map((n) =>
          n.id === notificationId ? { ...n, isRead: true } : n
        )
      };
    }
  );

  queryClient.setQueryData<UnreadCountResponse>(
    notificationsKeys.unreadCount(),
    (old) => {
      if (!old) return old;
      return { count: Math.max(0, old.count - 1) };
    }
  );
}

export function markAllNotificationsAsReadInCache(
  queryClient: QueryClient
): void {
  queryClient.setQueriesData<NotificationListResponse>(
    { queryKey: notificationsKeys.lists() },
    (old) => {
      if (!old) return old;
      return {
        ...old,
        data: old.data.map((n) => ({ ...n, isRead: true }))
      };
    }
  );

  queryClient.setQueryData<UnreadCountResponse>(
    notificationsKeys.unreadCount(),
    { count: 0 }
  );
}
