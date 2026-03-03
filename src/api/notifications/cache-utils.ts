import type { QueryClient } from '@tanstack/react-query';
import { notificationsKeys } from './keys';
import type { NotificationListResponse, NotificationResponse } from './types';

export interface NotificationOptimisticContext {
  previousLists: Map<string, NotificationListResponse>;
}

function getUnreadCountValue(response: NotificationListResponse): number {
  if (typeof response.unreadCount === 'number') {
    return response.unreadCount;
  }

  return response.data.filter((notification) => !notification.isRead).length;
}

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

function restoreAllListQueries(
  queryClient: QueryClient,
  previousLists: Map<string, NotificationListResponse>
): void {
  for (const [keyStr, data] of previousLists) {
    const key = JSON.parse(keyStr) as readonly unknown[];
    queryClient.setQueryData(key, data);
  }
}

function markNotificationAsReadInList(
  response: NotificationListResponse,
  notificationId: string
): NotificationListResponse {
  let didChange = false;
  const data = response.data.map((notification) => {
    if (notification.id !== notificationId) {
      return notification;
    }
    if (notification.isRead) {
      return notification;
    }
    didChange = true;

    return { ...notification, isRead: true };
  });

  const unreadCount = getUnreadCountValue(response);

  return {
    ...response,
    data,
    unreadCount: didChange ? Math.max(0, unreadCount - 1) : unreadCount
  };
}

export async function onMutateMarkAsRead(
  queryClient: QueryClient,
  notificationId: string
): Promise<NotificationOptimisticContext> {
  await queryClient.cancelQueries({ queryKey: notificationsKeys.lists() });

  const previousLists = saveAllListQueries(queryClient);

  queryClient.setQueriesData<NotificationListResponse>(
    { queryKey: notificationsKeys.lists() },
    (old) => {
      if (!old) return old;

      return markNotificationAsReadInList(old, notificationId);
    }
  );

  return { previousLists };
}

export async function onMutateMarkAllAsRead(
  queryClient: QueryClient
): Promise<NotificationOptimisticContext> {
  await queryClient.cancelQueries({ queryKey: notificationsKeys.lists() });

  const previousLists = saveAllListQueries(queryClient);

  queryClient.setQueriesData<NotificationListResponse>(
    { queryKey: notificationsKeys.lists() },
    (old) => {
      if (!old) return old;

      return {
        ...old,
        data: old.data.map((n) => ({ ...n, isRead: true })),
        unreadCount: 0
      };
    }
  );

  return { previousLists };
}

export function onErrorNotification(
  queryClient: QueryClient,
  context: NotificationOptimisticContext | undefined
): void {
  if (context?.previousLists) {
    restoreAllListQueries(queryClient, context.previousLists);
  }
}

export function onSettledNotification(queryClient: QueryClient): void {
  queryClient.invalidateQueries({ queryKey: notificationsKeys.lists() });
}

export function refetchNotifications(queryClient: QueryClient): void {
  queryClient.refetchQueries({ queryKey: notificationsKeys.lists() });
}

export function addNotificationToCache(
  queryClient: QueryClient,
  notification: NotificationResponse
): void {
  queryClient.setQueriesData<NotificationListResponse>(
    { queryKey: notificationsKeys.lists() },
    (old) => {
      if (!old) return old;

      if (old.data.some((n) => n.id === notification.id)) {
        return old;
      }

      return {
        ...old,
        data: [notification, ...old.data],
        meta: {
          ...old.meta,
          total: old.meta.total + 1
        },
        unreadCount: getUnreadCountValue(old) + 1
      };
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

      return markNotificationAsReadInList(old, notificationId);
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
        data: old.data.map((n) => ({ ...n, isRead: true })),
        unreadCount: 0
      };
    }
  );
}
