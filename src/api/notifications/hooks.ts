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
  notificationsListQueryOptions,
  notificationsUnreadCountQueryOptions
} from './query-options';
import { getNotificationsFn, getUnreadCountFn, markAllAsReadFn, markAsReadFn } from './requests';
import type {
  GetNotificationsQueryParams,
  MarkAsReadResponse,
  NotificationsQueryOptions
} from './types';

export const notifications = {
  useGetNotifications: (
    params?: GetNotificationsQueryParams,
    options?: NotificationsQueryOptions<
      Awaited<ReturnType<typeof getNotificationsFn>>
    >
  ) => {
    return useQuery({
      ...notificationsListQueryOptions(params),
      ...options
    });
  },

  useGetUnreadCount: (
    options?: NotificationsQueryOptions<
      Awaited<ReturnType<typeof getUnreadCountFn>>
    >
  ) => {
    return useQuery({
      ...notificationsUnreadCountQueryOptions(),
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
