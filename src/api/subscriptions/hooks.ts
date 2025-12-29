import {
  type UseMutationOptions,
  type UseQueryOptions,
  useMutation,
  useQuery,
  useQueryClient
} from '@tanstack/react-query';

import { authKeys } from '@/api/auth';

import { subscriptionsKeys } from './keys';
import {
  cancelSubscriptionFn,
  createBillingPortalFn,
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
  UpgradeSubscriptionRequest,
  UpgradeSubscriptionResponse
} from './types';

export const subscriptions = {
  useListSubscriptions: (
    referenceId?: string,
    options?: UseQueryOptions<ListSubscriptionsResponse, Error>
  ) => {
    return useQuery({
      queryKey: [...subscriptionsKeys.list, referenceId],
      queryFn: () => listSubscriptionsFn(referenceId),
      enabled: !!referenceId && (options?.enabled !== false),
      ...options
    });
  },

  useUpgradeSubscription: (
    options?: UseMutationOptions<
      UpgradeSubscriptionResponse,
      Error,
      UpgradeSubscriptionRequest
    >
  ) => {
    const queryClient = useQueryClient();

    return useMutation({
      mutationKey: subscriptionsKeys.upgrade,
      mutationFn: upgradeSubscriptionFn,
      ...options,
      onSuccess: (data, variables, onMutateResult, context) => {
        queryClient.invalidateQueries({ queryKey: subscriptionsKeys.all });
        queryClient.invalidateQueries({ queryKey: authKeys.getSession });
        options?.onSuccess?.(data, variables, onMutateResult, context);
      }
    });
  },

  useCancelSubscription: (
    options?: UseMutationOptions<
      CancelSubscriptionResponse,
      Error,
      CancelSubscriptionRequest
    >
  ) => {
    const queryClient = useQueryClient();

    return useMutation({
      mutationKey: subscriptionsKeys.cancel,
      mutationFn: cancelSubscriptionFn,
      ...options,
      onSuccess: (data, variables, onMutateResult, context) => {
        queryClient.invalidateQueries({ queryKey: subscriptionsKeys.all });
        queryClient.invalidateQueries({ queryKey: authKeys.getSession });
        options?.onSuccess?.(data, variables, onMutateResult, context);
      }
    });
  },

  useRestoreSubscription: (
    options?: UseMutationOptions<
      RestoreSubscriptionResponse,
      Error,
      RestoreSubscriptionRequest
    >
  ) => {
    const queryClient = useQueryClient();

    return useMutation({
      mutationKey: subscriptionsKeys.restore,
      mutationFn: restoreSubscriptionFn,
      ...options,
      onSuccess: (data, variables, onMutateResult, context) => {
        queryClient.invalidateQueries({ queryKey: subscriptionsKeys.all });
        queryClient.invalidateQueries({ queryKey: authKeys.getSession });
        options?.onSuccess?.(data, variables, onMutateResult, context);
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


