import {
  type UseQueryOptions,
  useMutation,
  useQuery,
  useQueryClient
} from '@tanstack/react-query';
import type { MutationCallbacks } from '../common/types';
import {
  type SubscriptionOptimisticContext,
  onErrorSubscription,
  onMutateSubscriptionAction,
  onSettledSubscription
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
  SubscriptionInfoResponse,
  SubscriptionPlansResponse,
  SubscriptionUsageResponse,
  UpgradeSubscriptionRequest,
  UpgradeSubscriptionResponse
} from './types';

export const hooks = {
  useSubscriptionInfo: (
    organizationId?: string,
    options?: Omit<
      UseQueryOptions<SubscriptionInfoResponse, Error>,
      'queryKey' | 'queryFn'
    >
  ) => {
    return useQuery({
      queryKey: keys.info(organizationId),
      queryFn: functions.getSubscriptionInfo,
      enabled: !!organizationId && options?.enabled !== false,
      ...options
    });
  },

  useSubscriptionUsage: (
    options?: Omit<
      UseQueryOptions<SubscriptionUsageResponse, Error>,
      'queryKey' | 'queryFn'
    >
  ) => {
    return useQuery({
      queryKey: keys.usage(),
      queryFn: functions.getSubscriptionUsage,
      ...options
    });
  },

  useSubscriptionPlans: (
    options?: Omit<
      UseQueryOptions<SubscriptionPlansResponse, Error>,
      'queryKey' | 'queryFn'
    >
  ) => {
    return useQuery({
      queryKey: keys.plans(),
      queryFn: functions.getSubscriptionPlans,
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
      queryKey: keys.list(referenceId),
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
