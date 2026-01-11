import {
  type UseMutationOptions,
  useMutation,
  useQuery,
  useQueryClient
} from '@tanstack/react-query';

import {
  type NotificationOptimisticContext,
  onErrorNotification,
  onMutateMarkAllAsRead,
  onMutateMarkAsRead,
  onSettledNotification
} from './cache-utils';
import { notificationsKeys } from './keys';
import {
  getNotificationsFn,
  getUnreadCountFn,
  markAllAsReadFn,
  markAsReadFn
} from './requests';
import type {
  GetNotificationsQueryParams,
  MarkAsReadResponse,
  NotificationsQueryOptions
} from './types';

const STALE_TIME = 1000 * 30;
const REFETCH_INTERVAL = 1000 * 15;

export const notifications = {
  useGetNotifications: (
    params?: GetNotificationsQueryParams,
    options?: NotificationsQueryOptions<
      Awaited<ReturnType<typeof getNotificationsFn>>
    >
  ) => {
    return useQuery({
      queryKey: notificationsKeys.list(params),
      queryFn: () => getNotificationsFn(params),
      staleTime: STALE_TIME,
      ...options
    });
  },

  useGetUnreadCount: (
    options?: NotificationsQueryOptions<
      Awaited<ReturnType<typeof getUnreadCountFn>>
    >
  ) => {
    return useQuery({
      queryKey: notificationsKeys.unreadCount(),
      queryFn: () => getUnreadCountFn(),
      staleTime: STALE_TIME,
      refetchInterval: REFETCH_INTERVAL,
      ...options
    });
  },

  useMarkAsRead: (
    options?: UseMutationOptions<
      MarkAsReadResponse,
      Error,
      string,
      NotificationOptimisticContext
    >
  ) => {
    const queryClient = useQueryClient();

    return useMutation<
      MarkAsReadResponse,
      Error,
      string,
      NotificationOptimisticContext
    >({
      mutationKey: notificationsKeys.markAsRead,
      mutationFn: markAsReadFn,
      onMutate: async (notificationId) => {
        return onMutateMarkAsRead(queryClient, notificationId);
      },
      onError: (error, variables, context) => {
        onErrorNotification(queryClient, context);
        options?.onError?.(error, variables, context);
      },
      onSettled: (data, error, variables, context) => {
        onSettledNotification(queryClient);
        options?.onSettled?.(data, error, variables, context);
      },
      onSuccess: (data, variables, context) => {
        options?.onSuccess?.(data, variables, context);
      }
    });
  },

  useMarkAllAsRead: (
    options?: UseMutationOptions<
      MarkAsReadResponse,
      Error,
      void,
      NotificationOptimisticContext
    >
  ) => {
    const queryClient = useQueryClient();

    return useMutation<
      MarkAsReadResponse,
      Error,
      void,
      NotificationOptimisticContext
    >({
      mutationKey: notificationsKeys.markAllAsRead,
      mutationFn: markAllAsReadFn,
      onMutate: async () => {
        return onMutateMarkAllAsRead(queryClient);
      },
      onError: (error, variables, context) => {
        onErrorNotification(queryClient, context);
        options?.onError?.(error, variables, context);
      },
      onSettled: (data, error, variables, context) => {
        onSettledNotification(queryClient);
        options?.onSettled?.(data, error, variables, context);
      },
      onSuccess: (data, variables, context) => {
        options?.onSuccess?.(data, variables, context);
      }
    });
  }
};
