import { useState } from 'react';
import { api as convexApi } from '@/lib/convex/api';
import { invalidateConvexQueriesForFunctionNames } from '@/lib/convex/cache-updates';
import type { MutationCallbacks } from '@/lib/convex/data/mutation-callbacks';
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
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { getFunctionName } from 'convex/server';

const ADMIN_PLAN_INVALIDATION_QUERY_NAMES = new Set([
  getFunctionName(convexApi.adminUsers.list),
  getFunctionName(convexApi.adminUsers.get),
  getFunctionName(convexApi.adminUsers.listClinicsForUser)
]);

export const hooks = {
  useGetActiveSubscription: (options?: SubscriptionsQueryOptions) => {
    const isEnabled = options?.enabled ?? true;
    const [currentTimestamp] = useState(() => Date.now());
    const query = useQuery({
      ...subscriptionQueries.active({ currentTimestamp }, isEnabled)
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
    const [currentTimestamp] = useState(() => Date.now());
    const query = useQuery({
      ...subscriptionQueries.clinic({ currentTimestamp }, isEnabled)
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
    const startTrial = useConvexMutation(convexApi.subscriptions.startTrial);

    return useConvexMutationRequest({
      mutation: (body: StartSubscriptionTrialRequest) => startTrial(body),
      ...options
    });
  },

  useChangeSubscriptionPlan: (
    options?: MutationCallbacks<
      ChangeSubscriptionPlanResponse,
      ChangeSubscriptionPlanRequest,
      void
    >
  ) => {
    const changePlan = useConvexMutation(convexApi.subscriptions.changePlan);

    return useConvexMutationRequest({
      mutation: (body: ChangeSubscriptionPlanRequest) => changePlan(body),
      ...options
    });
  },

  useCancelSubscription: (
    options?: MutationCallbacks<
      CancelSubscriptionResponse,
      CancelSubscriptionRequest,
      void
    >
  ) => {
    const cancelSubscription = useConvexMutation(
      convexApi.subscriptions.cancel
    );

    return useConvexMutationRequest({
      mutation: (body: CancelSubscriptionRequest) => cancelSubscription(body),
      ...options
    });
  },

  useRestoreSubscription: (
    options?: MutationCallbacks<
      RestoreSubscriptionResponse,
      RestoreSubscriptionRequest,
      void
    >
  ) => {
    const restoreSubscription = useConvexMutation(
      convexApi.subscriptions.restore
    );

    return useConvexMutationRequest({
      mutation: (body: RestoreSubscriptionRequest) => restoreSubscription(body),
      ...options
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
      mutation: (body: AdminActivateClinicPlanRequest) =>
        adminActivatePlan(body),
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
      mutation: (body: AdminExtendUserTrialRequest) =>
        adminExtendUserTrial(body),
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
      mutation: (body: AdminEndUserTrialRequest) => adminEndUserTrial(body),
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
      mutation: (body: AdminSetUserSubscriptionEndedRequest) =>
        adminSetUserSubscriptionEnded(body),
      ...options,
      onSuccess: async (data, variables, context) => {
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
