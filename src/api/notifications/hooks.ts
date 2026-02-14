import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import type { MutationCallbacks } from '../common/types';
import {
  type NotificationOptimisticContext,
  onErrorNotification,
  onMutateMarkAllAsRead,
  onMutateMarkAsRead,
  onSettledNotification
} from './cache-utils';
import { keys } from './keys';
import { functions } from './requests';
import type {
  GetNotificationsQueryParams,
  MarkAsReadResponse,
  NotificationsQueryOptions
} from './types';

export const hooks = {
  useGetNotifications: (
    params?: GetNotificationsQueryParams,
    options?: NotificationsQueryOptions<
      Awaited<ReturnType<typeof functions.getNotifications>>
    >
  ) => {
    return useQuery({
      queryKey: keys.list(params),
      queryFn: () => functions.getNotifications(params),
      staleTime: 1000 * 60 * 10,
      gcTime: 1000 * 60 * 60,
      refetchOnWindowFocus: false,
      refetchOnMount: false,
      refetchOnReconnect: true,
      ...options
    });
  },

  useMarkAsRead: (
    options?: MutationCallbacks<
      MarkAsReadResponse,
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
      mutationKey: keys.markAsRead,
      mutationFn: functions.markAsRead,
      onMutate: async (notificationId) => {
        const context = await onMutateMarkAsRead(queryClient, notificationId);
        await options?.onMutate?.(notificationId);

        return context;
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
    options?: MutationCallbacks<
      MarkAsReadResponse,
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
      mutationKey: keys.markAllAsRead,
      mutationFn: functions.markAllAsRead,
      onMutate: async () => {
        const context = await onMutateMarkAllAsRead(queryClient);
        await options?.onMutate?.();

        return context;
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

export const notifications = hooks;
