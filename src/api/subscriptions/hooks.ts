import {
  type UseMutationOptions,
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

const STALE_TIME = 1000 * 60 * 5;

export const subscriptions = {
  useSubscriptionUsage: (
    options?: Omit<UseQueryOptions<SubscriptionUsageResponse, Error>, 'queryKey' | 'queryFn'>
  ) => {
    return useQuery({
      queryKey: subscriptionsKeys.usage,
      queryFn: getSubscriptionUsageFn,
      staleTime: 1000 * 60 * 2, // 2 minutes - usage data changes frequently
      ...options
    });
  },

  useListSubscriptions: (
    referenceId?: string,
    options?: Omit<UseQueryOptions<ListSubscriptionsResponse, Error>, 'queryKey' | 'queryFn'>
  ) => {
    return useQuery({
      queryKey: [...subscriptionsKeys.list, referenceId],
      queryFn: () => listSubscriptionsFn(referenceId),
      enabled: !!referenceId && (options?.enabled !== false),
      staleTime: STALE_TIME,
      ...options
    });
  },

  useUpgradeSubscription: (
    options?: UseMutationOptions<
      UpgradeSubscriptionResponse,
      Error,
      UpgradeSubscriptionRequest,
      SubscriptionOptimisticContext
    >
  ) => {
    const queryClient = useQueryClient();

    return useMutation({
      mutationKey: subscriptionsKeys.upgrade,
      mutationFn: upgradeSubscriptionFn,
      onMutate: async (request, mutationCtx) => {
        const context = await onMutateSubscriptionAction(queryClient);
        await options?.onMutate?.(request, mutationCtx);
        return context;
      },
      onError: (error, variables, onMutateResult, mutationCtx) => {
        onErrorSubscription(queryClient, onMutateResult);
        options?.onError?.(error, variables, onMutateResult, mutationCtx);
      },
      onSettled: (data, error, variables, onMutateResult, mutationCtx) => {
        onSettledSubscription(queryClient);
        options?.onSettled?.(data, error, variables, onMutateResult, mutationCtx);
      },
      onSuccess: (data, variables, onMutateResult, mutationCtx) => {
        options?.onSuccess?.(data, variables, onMutateResult, mutationCtx);
      }
    });
  },

  useCancelSubscription: (
    options?: UseMutationOptions<
      CancelSubscriptionResponse,
      Error,
      CancelSubscriptionRequest,
      SubscriptionOptimisticContext
    >
  ) => {
    const queryClient = useQueryClient();

    return useMutation({
      mutationKey: subscriptionsKeys.cancel,
      mutationFn: cancelSubscriptionFn,
      onMutate: async (request, mutationCtx) => {
        const context = await onMutateSubscriptionAction(queryClient);
        await options?.onMutate?.(request, mutationCtx);
        return context;
      },
      onError: (error, variables, onMutateResult, mutationCtx) => {
        onErrorSubscription(queryClient, onMutateResult);
        options?.onError?.(error, variables, onMutateResult, mutationCtx);
      },
      onSettled: (data, error, variables, onMutateResult, mutationCtx) => {
        onSettledSubscription(queryClient);
        options?.onSettled?.(data, error, variables, onMutateResult, mutationCtx);
      },
      onSuccess: (data, variables, onMutateResult, mutationCtx) => {
        options?.onSuccess?.(data, variables, onMutateResult, mutationCtx);
      }
    });
  },

  useRestoreSubscription: (
    options?: UseMutationOptions<
      RestoreSubscriptionResponse,
      Error,
      RestoreSubscriptionRequest,
      SubscriptionOptimisticContext
    >
  ) => {
    const queryClient = useQueryClient();

    return useMutation({
      mutationKey: subscriptionsKeys.restore,
      mutationFn: restoreSubscriptionFn,
      onMutate: async (request, mutationCtx) => {
        const context = await onMutateSubscriptionAction(queryClient);
        await options?.onMutate?.(request, mutationCtx);
        return context;
      },
      onError: (error, variables, onMutateResult, mutationCtx) => {
        onErrorSubscription(queryClient, onMutateResult);
        options?.onError?.(error, variables, onMutateResult, mutationCtx);
      },
      onSettled: (data, error, variables, onMutateResult, mutationCtx) => {
        onSettledSubscription(queryClient);
        options?.onSettled?.(data, error, variables, onMutateResult, mutationCtx);
      },
      onSuccess: (data, variables, onMutateResult, mutationCtx) => {
        options?.onSuccess?.(data, variables, onMutateResult, mutationCtx);
      }
    });
  },

  useCreateBillingPortal: (
    options?: UseMutationOptions<
      CreateBillingPortalResponse,
      Error,
      CreateBillingPortalRequest
    >
  ) => {
    return useMutation({
      mutationKey: subscriptionsKeys.billingPortal,
      mutationFn: createBillingPortalFn,
      ...options
    });
  }
};
