import {
  type UseQueryOptions,
  useMutation,
  useQuery,
  useQueryClient
} from '@tanstack/react-query';

import {
  type SubscriptionOptimisticContext,
  onErrorSubscription,
  onMutateSubscriptionAction,
  onSettledSubscription
} from './cache-utils';
import { subscriptionsKeys } from './keys';
import {
  cancelSubscriptionFn,
  createBillingPortalFn,
  getSubscriptionUsageFn,
  listSubscriptionsFn,
  restoreSubscriptionFn,
  upgradeSubscriptionFn
} from './requests';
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

export const subscriptions = {
  useSubscriptionUsage: (
    options?: Omit<
      UseQueryOptions<SubscriptionUsageResponse, Error>,
      'queryKey' | 'queryFn'
    >
  ) => {
    return useQuery({
      queryKey: subscriptionsKeys.usage,
      queryFn: getSubscriptionUsageFn,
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
      queryKey: [...subscriptionsKeys.list, referenceId],
      queryFn: () => listSubscriptionsFn(referenceId),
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
      mutationKey: subscriptionsKeys.upgrade,
      mutationFn: upgradeSubscriptionFn,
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
      mutationKey: subscriptionsKeys.cancel,
      mutationFn: cancelSubscriptionFn,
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
      mutationKey: subscriptionsKeys.restore,
      mutationFn: restoreSubscriptionFn,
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
      mutationKey: subscriptionsKeys.billingPortal,
      mutationFn: createBillingPortalFn,
      onSuccess: options?.onSuccess,
      onError: options?.onError,
      onSettled: options?.onSettled
    });
  }
};
