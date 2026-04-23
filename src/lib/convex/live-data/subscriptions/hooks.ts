import { useEffect } from 'react';
import { api as convexApi } from '@/lib/convex/api';
import { useConvexAuthedQuerySkip } from '@/lib/convex/use-authed-query-skip';
import { useQueryClient, useMutation } from '@/lib/convex/live-state';
import { useQuery as useConvexQuery } from 'convex/react';
import type { MutationCallbacks } from '../common/types';
import { onSettledSubscription } from './cache-utils';
import { keys } from './keys';
import { functions } from './requests';
import type {
  CancelSubscriptionRequest,
  CancelSubscriptionResponse,
  ChangeSubscriptionPlanRequest,
  ChangeSubscriptionPlanResponse,
  SubscriptionInfoResponse,
  SubscriptionPlansResponse,
  SubscriptionUsageResponse,
  RestoreSubscriptionRequest,
  RestoreSubscriptionResponse
} from '../common/api-types';

function resolveSubscriptionsEnabled(
  convexAuthedQuerySkip: boolean,
  enabled: unknown
) {
  return enabled === false ? false : !convexAuthedQuerySkip;
}

function syncSubscriptionInfoCache(
  queryClient: ReturnType<typeof useQueryClient>,
  organizationId: string | undefined,
  response: SubscriptionInfoResponse | null | undefined
) {
  if (response === undefined) {
    return;
  }

  queryClient.setQueryData(keys.info(organizationId), response);
}

function syncSubscriptionUsageCache(
  queryClient: ReturnType<typeof useQueryClient>,
  response: SubscriptionUsageResponse | null | undefined
) {
  if (response === undefined) {
    return;
  }

  queryClient.setQueryData(keys.usage(), response);
}

function syncSubscriptionPlansCache(
  queryClient: ReturnType<typeof useQueryClient>,
  response: SubscriptionPlansResponse | null | undefined
) {
  if (response === undefined) {
    return;
  }

  queryClient.setQueryData(keys.plans(), response);
}

function noopRefetch() {
  return Promise.resolve();
}

export const hooks = {
  useSubscriptionInfo: (
    organizationId?: string,
    options?: {
      enabled?: boolean;
    }
  ) => {
    const queryClient = useQueryClient();
    const convexAuthedQuerySkip = useConvexAuthedQuerySkip();
    const { enabled = true } = options ?? {};
    const isEnabled =
      !!organizationId &&
      resolveSubscriptionsEnabled(convexAuthedQuerySkip, enabled);
    const live = useConvexQuery(
      convexApi.subscriptions.getForActiveClinic,
      isEnabled ? {} : 'skip'
    );
    const isLoading = convexAuthedQuerySkip ? false : live === undefined;
    const data =
      live === undefined
        ? undefined
        : (live as SubscriptionInfoResponse | null);

    useEffect(() => {
      syncSubscriptionInfoCache(queryClient, organizationId, data);
    }, [data, organizationId, queryClient]);

    return {
      data,
      isLoading,
      isError: false,
      isPending: isLoading,
      isSuccess: !isLoading,
      isFetching: isLoading,
      error: null,
      refetch: noopRefetch,
      failureCount: 0,
      failureReason: null,
      isIdle: !isEnabled,
      status: isLoading ? 'pending' : 'success',
      fetchStatus: isLoading ? 'fetching' : 'idle',
      isStale: false,
      dataUpdatedAt: 0
    } as const;
  },

  useSubscriptionUsage: (options?: { enabled?: boolean }) => {
    const queryClient = useQueryClient();
    const convexAuthedQuerySkip = useConvexAuthedQuerySkip();
    const { enabled } = options ?? {};
    const isEnabled = resolveSubscriptionsEnabled(
      convexAuthedQuerySkip,
      enabled
    );
    const live = useConvexQuery(
      convexApi.subscriptions.getUsage,
      isEnabled ? {} : 'skip'
    );
    const isLoading = convexAuthedQuerySkip ? false : live === undefined;
    const data = live as SubscriptionUsageResponse | undefined;

    useEffect(() => {
      syncSubscriptionUsageCache(queryClient, data);
    }, [data, queryClient]);

    return {
      data,
      isLoading,
      isError: false,
      isPending: isLoading,
      isSuccess: !isLoading,
      isFetching: isLoading,
      error: null,
      refetch: noopRefetch,
      failureCount: 0,
      failureReason: null,
      isIdle: !isEnabled,
      status: isLoading ? 'pending' : 'success',
      fetchStatus: isLoading ? 'fetching' : 'idle',
      isStale: false,
      dataUpdatedAt: 0
    } as const;
  },

  useSubscriptionPlans: (options?: { enabled?: boolean }) => {
    const queryClient = useQueryClient();
    const convexAuthedQuerySkip = useConvexAuthedQuerySkip();
    const { enabled } = options ?? {};
    const isEnabled = resolveSubscriptionsEnabled(
      convexAuthedQuerySkip,
      enabled
    );
    const live = useConvexQuery(
      convexApi.subscriptions.getPlans,
      isEnabled ? {} : 'skip'
    );
    const isLoading = convexAuthedQuerySkip ? false : live === undefined;
    const data = live as SubscriptionPlansResponse | undefined;

    useEffect(() => {
      syncSubscriptionPlansCache(queryClient, data);
    }, [data, queryClient]);

    return {
      data,
      isLoading,
      isError: false,
      isPending: isLoading,
      isSuccess: !isLoading,
      isFetching: isLoading,
      error: null,
      refetch: noopRefetch,
      failureCount: 0,
      failureReason: null,
      isIdle: !isEnabled,
      status: isLoading ? 'pending' : 'success',
      fetchStatus: isLoading ? 'fetching' : 'idle',
      isStale: false,
      dataUpdatedAt: 0
    } as const;
  },

  useChangeSubscriptionPlan: (
    options?: MutationCallbacks<
      ChangeSubscriptionPlanResponse,
      ChangeSubscriptionPlanRequest,
      void
    >
  ) => {
    const queryClient = useQueryClient();

    return useMutation({
      mutationKey: keys.changePlan,
      mutationFn: functions.changeSubscriptionPlan,
      onError: (error, variables) => {
        options?.onError?.(error, variables, undefined);
      },
      onSettled: (data, error, variables) => {
        onSettledSubscription(queryClient);
        options?.onSettled?.(data, error, variables, undefined);
      },
      onSuccess: (data, variables) => {
        syncSubscriptionInfoCache(queryClient, variables.clinicId, data);
        options?.onSuccess?.(data, variables, undefined);
      }
    });
  },

  useCancelSubscription: (
    options?: MutationCallbacks<
      CancelSubscriptionResponse,
      CancelSubscriptionRequest,
      void
    >
  ) => {
    const queryClient = useQueryClient();

    return useMutation({
      mutationKey: keys.cancel,
      mutationFn: functions.cancelSubscription,
      onError: (error, variables) => {
        options?.onError?.(error, variables, undefined);
      },
      onSettled: (data, error, variables) => {
        onSettledSubscription(queryClient);
        options?.onSettled?.(data, error, variables, undefined);
      },
      onSuccess: (data, variables) => {
        syncSubscriptionInfoCache(queryClient, variables.clinicId, data);
        options?.onSuccess?.(data, variables, undefined);
      }
    });
  },

  useRestoreSubscription: (
    options?: MutationCallbacks<
      RestoreSubscriptionResponse,
      RestoreSubscriptionRequest,
      void
    >
  ) => {
    const queryClient = useQueryClient();

    return useMutation({
      mutationKey: keys.restore,
      mutationFn: functions.restoreSubscription,
      onError: (error, variables) => {
        options?.onError?.(error, variables, undefined);
      },
      onSettled: (data, error, variables) => {
        onSettledSubscription(queryClient);
        options?.onSettled?.(data, error, variables, undefined);
      },
      onSuccess: (data, variables) => {
        syncSubscriptionInfoCache(queryClient, variables.clinicId, data);
        options?.onSuccess?.(data, variables, undefined);
      }
    });
  }
};

export const subscriptions = hooks;
