import {
  type UseQueryOptions,
  useMutation,
  useQuery,
  useQueryClient
} from '@tanstack/react-query';

import {
  onErrorSubscription,
  onMutateSubscriptionAction,
  onSettledSubscription,
  type SubscriptionOptimisticContext
} from './cache-utils';
import { keys } from './keys';
import { functions } from './requests';
import type {
  CancelSubscriptionRequest,
  CancelSubscriptionResponse,
  CreateBillingPortalRequest,
  CreateBillingPortalResponse,
  ListSubscriptionsResponse,
  RestoreSubscriptionRequest,
  RestoreSubscriptionResponse,
  SubscriptionUsageResponse,
  UpgradeSubscriptionRequest,
  UpgradeSubscriptionResponse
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
  useSubscriptionUsage: (
    options?: Omit<
      UseQueryOptions<SubscriptionUsageResponse, Error>,
      'queryKey' | 'queryFn'
    >
  ) => {
    return useQuery({
      queryKey: keys.usage,
      queryFn: functions.getSubscriptionUsage,
      ...options
    });
  },

  useListSubscriptions: (
    referenceId?: string,
    options?: Omit<
      UseQueryOptions<ListSubscriptionsResponse, Error>,
      'queryKey' | 'queryFn'
    >
  ) => {
    return useQuery({
      queryKey: [...keys.list, referenceId],
      queryFn: () => functions.listSubscriptions(referenceId),
      enabled: !!referenceId && options?.enabled !== false,
      ...options
    });
  },

  useUpgradeSubscription: (
    options?: MutationCallbacks<
      UpgradeSubscriptionResponse,
      UpgradeSubscriptionRequest,
      SubscriptionOptimisticContext
    >
  ) => {
    const queryClient = useQueryClient();
    return useMutation({
      mutationKey: keys.upgrade,
      mutationFn: functions.upgradeSubscription,
      onMutate: async (request) => {
        const context = await onMutateSubscriptionAction(queryClient);
        await options?.onMutate?.(request);
        return context;
      },
      onError: (error, variables, context) => {
        onErrorSubscription(queryClient, context);
        options?.onError?.(error, variables, context);
      },
      onSettled: (data, error, variables, context) => {
        onSettledSubscription(queryClient);
        options?.onSettled?.(data, error, variables, context);
      },
      onSuccess: (data, variables, context) => {
        options?.onSuccess?.(data, variables, context);
      }
    });
  },

  useCancelSubscription: (
    options?: MutationCallbacks<
      CancelSubscriptionResponse,
      CancelSubscriptionRequest,
      SubscriptionOptimisticContext
    >
  ) => {
    const queryClient = useQueryClient();
    return useMutation({
      mutationKey: keys.cancel,
      mutationFn: functions.cancelSubscription,
      onMutate: async (request) => {
        const context = await onMutateSubscriptionAction(queryClient);
        await options?.onMutate?.(request);
        return context;
      },
      onError: (error, variables, context) => {
        onErrorSubscription(queryClient, context);
        options?.onError?.(error, variables, context);
      },
      onSettled: (data, error, variables, context) => {
        onSettledSubscription(queryClient);
        options?.onSettled?.(data, error, variables, context);
      },
      onSuccess: (data, variables, context) => {
        options?.onSuccess?.(data, variables, context);
      }
    });
  },

  useRestoreSubscription: (
    options?: MutationCallbacks<
      RestoreSubscriptionResponse,
      RestoreSubscriptionRequest,
      SubscriptionOptimisticContext
    >
  ) => {
    const queryClient = useQueryClient();
    return useMutation({
      mutationKey: keys.restore,
      mutationFn: functions.restoreSubscription,
      onMutate: async (request) => {
        const context = await onMutateSubscriptionAction(queryClient);
        await options?.onMutate?.(request);
        return context;
      },
      onError: (error, variables, context) => {
        onErrorSubscription(queryClient, context);
        options?.onError?.(error, variables, context);
      },
      onSettled: (data, error, variables, context) => {
        onSettledSubscription(queryClient);
        options?.onSettled?.(data, error, variables, context);
      },
      onSuccess: (data, variables, context) => {
        options?.onSuccess?.(data, variables, context);
      }
    });
  },

  useCreateBillingPortal: (
    options?: MutationCallbacks<
      CreateBillingPortalResponse,
      CreateBillingPortalRequest,
      void
    >
  ) => {
    return useMutation({
      mutationKey: keys.billingPortal,
      mutationFn: functions.createBillingPortal,
      onSuccess: options?.onSuccess,
      onError: options?.onError,
      onSettled: options?.onSettled
    });
  }
};

export const subscriptions = hooks;
