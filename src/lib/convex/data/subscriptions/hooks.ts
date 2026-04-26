import { api as convexApi } from '@/lib/convex/api';
import type { MutationCallbacks } from '@/lib/convex/data/mutation-callbacks';
import { queries as subscriptionQueries } from '@/lib/convex/data/subscriptions/queries';
import type {
  ActiveSubscriptionInfoResponse,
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
import { useQuery } from '@tanstack/react-query';

export const hooks = {
  useGetActiveSubscription: (options?: SubscriptionsQueryOptions) => {
    const isEnabled = options?.enabled ?? true;
    const query = useQuery({
      ...subscriptionQueries.active(undefined, isEnabled)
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
      ...subscriptionQueries.clinic(undefined, isEnabled)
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
  }
};

export const subscriptions = hooks;
