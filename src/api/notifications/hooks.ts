import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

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

interface MutationCallbacks<TData, TVariables, TContext> {
  onMutate?: (
    variables: TVariables
  ) => Promise<TContext | undefined> | TContext | undefined;
  onSuccess?: (
    data: TData,
    variables: TVariables,
    context: TContext | undefined
  ) => void;
  onError?: (
    error: Error,
    variables: TVariables,
    context: TContext | undefined
  ) => void;
  onSettled?: (
    data: TData | undefined,
    error: Error | null,
    variables: TVariables,
    context: TContext | undefined
  ) => void;
}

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
      staleTime: Infinity,
      gcTime: Infinity,
      refetchOnWindowFocus: false,
      refetchOnMount: false,
      refetchOnReconnect: false,
      ...options
    });
  },

  useGetUnreadCount: (
    options?: NotificationsQueryOptions<
      Awaited<ReturnType<typeof functions.getUnreadCount>>
    >
  ) => {
    return useQuery({
      queryKey: keys.unreadCount(),
      queryFn: () => functions.getUnreadCount(),
      staleTime: Infinity,
      gcTime: Infinity,
      refetchOnWindowFocus: false,
      refetchOnMount: false,
      refetchOnReconnect: false,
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

export const notifications = hooks;
