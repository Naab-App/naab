import { api as convexApi } from '@/lib/convex/api';
import { invalidateConvexQueriesForFunctionNames } from '@/lib/convex/cache-updates';
import type { MutationCallbacks } from '@/lib/convex/data/mutation-callbacks';
import {
  applyOptimisticAdminActivatePlan,
  applyOptimisticAdminEndUserTrial,
  applyOptimisticAdminExtendUserTrial,
  applyOptimisticAdminSetUserSubscriptionEnded,
  applyOptimisticSubscriptionCancel,
  applyOptimisticSubscriptionChangePlan,
  applyOptimisticSubscriptionRestore,
  applyOptimisticSubscriptionStartTrial,
  syncAdminEndUserTrialToCache,
  syncAdminExtendUserTrialToCache,
  syncAdminSetUserSubscriptionEndedToCache,
  syncSubscriptionInfoToCache
} from '@/lib/convex/data/subscriptions/optimistics';
import { queries as subscriptionQueries } from '@/lib/convex/data/subscriptions/queries';
import type {
  ActiveSubscriptionInfoResponse,
  AdminActivateClinicPlanRequest,
  AdminActivateClinicPlanResponse,
  AdminEndUserTrialRequest,
  AdminEndUserTrialResponse,
  AdminExtendUserTrialRequest,
  AdminExtendUserTrialResponse,
  AdminSetUserSubscriptionEndedRequest,
  AdminSetUserSubscriptionEndedResponse,
  CancelSubscriptionRequest,
  CancelSubscriptionResponse,
  ChangeSubscriptionPlanRequest,
  ChangeSubscriptionPlanResponse,
  GetSubscriptionPlansQueryParams,
  RestoreSubscriptionRequest,
  RestoreSubscriptionResponse,
  StartSubscriptionTrialRequest,
  StartSubscriptionTrialResponse,
  SubscriptionInfoResponse,
  SubscriptionsQueryOptions
} from '@/lib/convex/data/subscriptions/types';
import {
  useMutation as useConvexMutation,
  useConvexMutationRequest
} from '@/lib/convex/hooks';
import { STALE_TIME } from '@/lib/convex/query-timing';
import {
  type QueryClient,
  useQuery,
  useQueryClient
} from '@tanstack/react-query';
import { getFunctionName } from 'convex/server';

const SUBSCRIPTION_INVALIDATION_QUERY_NAMES = new Set([
  getFunctionName(convexApi.subscriptions.getForActiveClinic),
  getFunctionName(convexApi.subscriptions.getForClinic),
  getFunctionName(convexApi.subscriptions.getPlans)
]);

const ADMIN_PLAN_INVALIDATION_QUERY_NAMES = new Set([
  getFunctionName(convexApi.adminUsers.list),
  getFunctionName(convexApi.adminUsers.get),
  getFunctionName(convexApi.adminUsers.listClinicsForUser)
]);

function refreshSubscriptionQueriesInBackground(queryClient: QueryClient) {
  void invalidateConvexQueriesForFunctionNames(
    queryClient,
    SUBSCRIPTION_INVALIDATION_QUERY_NAMES
  );
}

function refreshAdminPlanQueriesInBackground(queryClient: QueryClient) {
  void invalidateConvexQueriesForFunctionNames(
    queryClient,
    ADMIN_PLAN_INVALIDATION_QUERY_NAMES
  );
}

export const hooks = {
  useGetActiveSubscription: (options?: SubscriptionsQueryOptions) => {
    const isEnabled = options?.enabled ?? true;
    const query = useQuery({
      ...subscriptionQueries.active(undefined, isEnabled),
      staleTime: STALE_TIME.SHORT
    }) as ReturnType<typeof useQuery> & {
      data: ActiveSubscriptionInfoResponse | undefined;
    };

    return {
      ...query,
      isPending: isEnabled && query.isPending
    };
  },

  useGetClinicSubscription: (options?: SubscriptionsQueryOptions) => {
    const isEnabled = options?.enabled ?? true;
    const query = useQuery({
      ...subscriptionQueries.clinic(undefined, isEnabled),
      staleTime: STALE_TIME.SHORT
    }) as ReturnType<typeof useQuery> & {
      data: SubscriptionInfoResponse | undefined;
    };

    return {
      ...query,
      isPending: isEnabled && query.isPending
    };
  },

  useGetSubscriptionPlans: (
    params?: GetSubscriptionPlansQueryParams,
    options?: SubscriptionsQueryOptions
  ) => {
    const query = useQuery({
      ...subscriptionQueries.plans(params, options?.enabled)
    });

    return {
      ...query,
      isPending: (options?.enabled ?? true) && query.isPending
    };
  },

  useStartSubscriptionTrial: (
    options?: MutationCallbacks<
      StartSubscriptionTrialResponse,
      StartSubscriptionTrialRequest,
      void
    >
  ) => {
    const queryClient = useQueryClient();
    const startTrial = useConvexMutation(convexApi.subscriptions.startTrial);

    return useConvexMutationRequest({
      mutation: async (body: StartSubscriptionTrialRequest) => {
        const optimistic = applyOptimisticSubscriptionStartTrial(
          queryClient,
          body
        );

        try {
          const data = await startTrial(body);
          syncSubscriptionInfoToCache(queryClient, data);

          return data;
        } catch (error) {
          optimistic.rollback();
          refreshSubscriptionQueriesInBackground(queryClient);

          throw error;
        }
      },
      ...options,
      onSuccess: async (data, variables, context) => {
        syncSubscriptionInfoToCache(queryClient, data);
        refreshSubscriptionQueriesInBackground(queryClient);
        await options?.onSuccess?.(data, variables, context);
      }
    });
  },

  useChangeSubscriptionPlan: (
    options?: MutationCallbacks<
      ChangeSubscriptionPlanResponse,
      ChangeSubscriptionPlanRequest,
      void
    >
  ) => {
    const queryClient = useQueryClient();
    const changePlan = useConvexMutation(convexApi.subscriptions.changePlan);

    return useConvexMutationRequest({
      mutation: async (body: ChangeSubscriptionPlanRequest) => {
        const optimistic = applyOptimisticSubscriptionChangePlan(
          queryClient,
          body
        );

        try {
          const data = await changePlan(body);
          syncSubscriptionInfoToCache(queryClient, data);

          return data;
        } catch (error) {
          optimistic.rollback();
          refreshSubscriptionQueriesInBackground(queryClient);

          throw error;
        }
      },
      ...options,
      onSuccess: async (data, variables, context) => {
        syncSubscriptionInfoToCache(queryClient, data);
        refreshSubscriptionQueriesInBackground(queryClient);
        await options?.onSuccess?.(data, variables, context);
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
    const cancelSubscription = useConvexMutation(
      convexApi.subscriptions.cancel
    );

    return useConvexMutationRequest({
      mutation: async (body: CancelSubscriptionRequest) => {
        const optimistic = applyOptimisticSubscriptionCancel(queryClient, body);

        try {
          const data = await cancelSubscription(body);
          syncSubscriptionInfoToCache(queryClient, data);

          return data;
        } catch (error) {
          optimistic.rollback();
          refreshSubscriptionQueriesInBackground(queryClient);

          throw error;
        }
      },
      ...options,
      onSuccess: async (data, variables, context) => {
        syncSubscriptionInfoToCache(queryClient, data);
        refreshSubscriptionQueriesInBackground(queryClient);
        await options?.onSuccess?.(data, variables, context);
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
    const restoreSubscription = useConvexMutation(
      convexApi.subscriptions.restore
    );

    return useConvexMutationRequest({
      mutation: async (body: RestoreSubscriptionRequest) => {
        const optimistic = applyOptimisticSubscriptionRestore(
          queryClient,
          body
        );

        try {
          const data = await restoreSubscription(body);
          syncSubscriptionInfoToCache(queryClient, data);

          return data;
        } catch (error) {
          optimistic.rollback();
          refreshSubscriptionQueriesInBackground(queryClient);

          throw error;
        }
      },
      ...options,
      onSuccess: async (data, variables, context) => {
        syncSubscriptionInfoToCache(queryClient, data);
        refreshSubscriptionQueriesInBackground(queryClient);
        await options?.onSuccess?.(data, variables, context);
      }
    });
  },

  useAdminActivateClinicPlan: (
    options?: MutationCallbacks<
      AdminActivateClinicPlanResponse,
      AdminActivateClinicPlanRequest,
      void
    >
  ) => {
    const queryClient = useQueryClient();
    const adminActivatePlan = useConvexMutation(
      convexApi.subscriptions.adminActivatePlan
    );

    return useConvexMutationRequest({
      mutation: async (body: AdminActivateClinicPlanRequest) => {
        const optimistic = applyOptimisticAdminActivatePlan(queryClient, body);

        try {
          return await adminActivatePlan(body);
        } catch (error) {
          optimistic.rollback();
          refreshAdminPlanQueriesInBackground(queryClient);

          throw error;
        }
      },
      ...options,
      onSuccess: async (data, variables, context) => {
        await invalidateConvexQueriesForFunctionNames(
          queryClient,
          ADMIN_PLAN_INVALIDATION_QUERY_NAMES
        );
        await options?.onSuccess?.(data, variables, context);
      }
    });
  },

  useAdminExtendUserTrial: (
    options?: MutationCallbacks<
      AdminExtendUserTrialResponse,
      AdminExtendUserTrialRequest,
      void
    >
  ) => {
    const queryClient = useQueryClient();
    const adminExtendUserTrial = useConvexMutation(
      convexApi.subscriptions.adminExtendUserTrial
    );

    return useConvexMutationRequest({
      mutation: async (body: AdminExtendUserTrialRequest) => {
        const optimistic = applyOptimisticAdminExtendUserTrial(
          queryClient,
          body
        );

        try {
          const data = await adminExtendUserTrial(body);
          syncAdminExtendUserTrialToCache(queryClient, data);

          return data;
        } catch (error) {
          optimistic.rollback();
          refreshAdminPlanQueriesInBackground(queryClient);

          throw error;
        }
      },
      ...options,
      onSuccess: async (data, variables, context) => {
        syncAdminExtendUserTrialToCache(queryClient, data);
        await invalidateConvexQueriesForFunctionNames(
          queryClient,
          ADMIN_PLAN_INVALIDATION_QUERY_NAMES
        );
        await options?.onSuccess?.(data, variables, context);
      }
    });
  },

  useAdminEndUserTrial: (
    options?: MutationCallbacks<
      AdminEndUserTrialResponse,
      AdminEndUserTrialRequest,
      void
    >
  ) => {
    const queryClient = useQueryClient();
    const adminEndUserTrial = useConvexMutation(
      convexApi.subscriptions.adminEndUserTrial
    );

    return useConvexMutationRequest({
      mutation: async (body: AdminEndUserTrialRequest) => {
        const optimistic = applyOptimisticAdminEndUserTrial(queryClient, body);

        try {
          const data = await adminEndUserTrial(body);
          syncAdminEndUserTrialToCache(queryClient, data);

          return data;
        } catch (error) {
          optimistic.rollback();
          refreshAdminPlanQueriesInBackground(queryClient);

          throw error;
        }
      },
      ...options,
      onSuccess: async (data, variables, context) => {
        syncAdminEndUserTrialToCache(queryClient, data);
        await invalidateConvexQueriesForFunctionNames(
          queryClient,
          ADMIN_PLAN_INVALIDATION_QUERY_NAMES
        );
        await options?.onSuccess?.(data, variables, context);
      }
    });
  },

  useAdminSetUserSubscriptionEnded: (
    options?: MutationCallbacks<
      AdminSetUserSubscriptionEndedResponse,
      AdminSetUserSubscriptionEndedRequest,
      void
    >
  ) => {
    const queryClient = useQueryClient();
    const adminSetUserSubscriptionEnded = useConvexMutation(
      convexApi.subscriptions.adminSetUserSubscriptionEnded
    );

    return useConvexMutationRequest({
      mutation: async (body: AdminSetUserSubscriptionEndedRequest) => {
        const optimistic = applyOptimisticAdminSetUserSubscriptionEnded(
          queryClient,
          body
        );

        try {
          const data = await adminSetUserSubscriptionEnded(body);
          syncAdminSetUserSubscriptionEndedToCache(queryClient, data);

          return data;
        } catch (error) {
          optimistic.rollback();
          refreshAdminPlanQueriesInBackground(queryClient);

          throw error;
        }
      },
      ...options,
      onSuccess: async (data, variables, context) => {
        syncAdminSetUserSubscriptionEndedToCache(queryClient, data);
        await invalidateConvexQueriesForFunctionNames(
          queryClient,
          ADMIN_PLAN_INVALIDATION_QUERY_NAMES
        );
        await options?.onSuccess?.(data, variables, context);
      }
    });
  }
};

export const subscriptions = hooks;
