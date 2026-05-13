import { api as convexApi } from '@/lib/convex/api';
import {
  type OptimisticCacheRollback,
  createOptimisticCacheRollback,
  getConvexQueryArgs,
  isConvexQueryKeyForFunctionName,
  setQueryDataWithOptionalOptimisticRollback
} from '@/lib/convex/cache-updates';
import type {
  NotificationListResponse,
  NotificationResponse,
  UnreadNotificationsCountResponse
} from '@/lib/convex/data/notifications/types';
import type { QueryClient } from '@tanstack/react-query';
import { getFunctionName } from 'convex/server';

const NOTIFICATION_LIST_QUERY_NAME = getFunctionName(
  convexApi.notifications.listMine
);
const UNREAD_NOTIFICATION_COUNT_QUERY_NAME = getFunctionName(
  convexApi.notifications.getUnreadCount
);

export interface OptimisticNotificationReadSnapshot {
  rollback: () => void;
}

function isUnreadOnlyNotificationList(queryKey: readonly unknown[]): boolean {
  return getConvexQueryArgs(queryKey)?.unreadOnly === true;
}

function markNotificationRead(
  notification: NotificationResponse,
  readAt: number
): NotificationResponse {
  if (notification.isRead) {
    return notification;
  }

  return {
    ...notification,
    isRead: true,
    readAt
  };
}

function markNotificationReadInList(
  previous: NotificationListResponse | undefined,
  notificationId: string,
  readAt: number,
  unreadOnly: boolean
): NotificationListResponse | undefined {
  if (!previous) {
    return previous;
  }

  if (unreadOnly) {
    const next = previous.filter(
      (notification) => notification._id !== notificationId
    );

    return next.length === previous.length ? previous : next;
  }

  let didChange = false;
  const next = previous.map((notification) => {
    if (notification._id !== notificationId || notification.isRead) {
      return notification;
    }

    didChange = true;

    return markNotificationRead(notification, readAt);
  });

  return didChange ? next : previous;
}

function markAllNotificationsReadInList(
  previous: NotificationListResponse | undefined,
  readAt: number,
  unreadOnly: boolean
): NotificationListResponse | undefined {
  if (!previous) {
    return previous;
  }

  if (unreadOnly) {
    return previous.length === 0 ? previous : [];
  }

  let didChange = false;
  const next = previous.map((notification) => {
    if (notification.isRead) {
      return notification;
    }

    didChange = true;

    return markNotificationRead(notification, readAt);
  });

  return didChange ? next : previous;
}

function updateNotificationListQueries(
  queryClient: QueryClient,
  rollbacks: OptimisticCacheRollback[],
  updater: (
    previous: NotificationListResponse | undefined,
    unreadOnly: boolean
  ) => NotificationListResponse | undefined
): void {
  const queries = queryClient.getQueryCache().findAll({
    predicate: (query) =>
      isConvexQueryKeyForFunctionName(
        query.queryKey,
        NOTIFICATION_LIST_QUERY_NAME
      )
  });

  for (const query of queries) {
    setQueryDataWithOptionalOptimisticRollback<NotificationListResponse>(
      queryClient,
      query.queryKey,
      (previous) =>
        updater(previous, isUnreadOnlyNotificationList(query.queryKey)),
      rollbacks
    );
  }
}

function updateUnreadCountQueries(
  queryClient: QueryClient,
  rollbacks: OptimisticCacheRollback[],
  updater: (
    previous: UnreadNotificationsCountResponse | undefined
  ) => UnreadNotificationsCountResponse | undefined
): void {
  const queries = queryClient.getQueryCache().findAll({
    predicate: (query) =>
      isConvexQueryKeyForFunctionName(
        query.queryKey,
        UNREAD_NOTIFICATION_COUNT_QUERY_NAME
      )
  });

  for (const query of queries) {
    setQueryDataWithOptionalOptimisticRollback<UnreadNotificationsCountResponse>(
      queryClient,
      query.queryKey,
      updater,
      rollbacks
    );
  }
}

function getCachedNotification(
  queryClient: QueryClient,
  notificationId: string
): NotificationResponse | null {
  const queries = queryClient.getQueryCache().findAll({
    predicate: (query) =>
      isConvexQueryKeyForFunctionName(
        query.queryKey,
        NOTIFICATION_LIST_QUERY_NAME
      )
  });

  for (const query of queries) {
    const notifications = queryClient.getQueryData<NotificationListResponse>(
      query.queryKey
    );
    const notification = notifications?.find(
      (item) => item._id === notificationId
    );
    if (notification) {
      return notification;
    }
  }

  return null;
}

function createSnapshot(
  queryClient: QueryClient,
  rollbacks: OptimisticCacheRollback[]
): OptimisticNotificationReadSnapshot {
  return {
    rollback:
      rollbacks.length > 0
        ? createOptimisticCacheRollback(queryClient, rollbacks)
        : () => undefined
  };
}

export function applyOptimisticNotificationRead(
  queryClient: QueryClient,
  notificationId: string
): OptimisticNotificationReadSnapshot {
  const rollbacks: OptimisticCacheRollback[] = [];
  const readAt = Date.now();
  const cachedNotification = getCachedNotification(queryClient, notificationId);
  const shouldDecrementUnreadCount = cachedNotification?.isRead !== true;

  updateNotificationListQueries(
    queryClient,
    rollbacks,
    (previous, unreadOnly) =>
      markNotificationReadInList(previous, notificationId, readAt, unreadOnly)
  );

  if (shouldDecrementUnreadCount) {
    updateUnreadCountQueries(queryClient, rollbacks, (previous) =>
      previous === undefined ? previous : Math.max(0, previous - 1)
    );
  }

  return createSnapshot(queryClient, rollbacks);
}

export function applyOptimisticAllNotificationsRead(
  queryClient: QueryClient
): OptimisticNotificationReadSnapshot {
  const rollbacks: OptimisticCacheRollback[] = [];
  const readAt = Date.now();

  updateNotificationListQueries(
    queryClient,
    rollbacks,
    (previous, unreadOnly) =>
      markAllNotificationsReadInList(previous, readAt, unreadOnly)
  );
  updateUnreadCountQueries(queryClient, rollbacks, (previous) =>
    previous === undefined ? previous : 0
  );

  return createSnapshot(queryClient, rollbacks);
}
