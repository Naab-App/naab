import { api as convexApi } from '@/lib/convex/api';
import { convexClient } from '@/lib/convex/client';
import type {
  CancelSubscriptionRequest,
  CancelSubscriptionResponse,
  ChangeSubscriptionPlanRequest,
  ChangeSubscriptionPlanResponse,
  ConvexSubscriptionPlan,
  RestoreSubscriptionRequest,
  RestoreSubscriptionResponse,
  SubscriptionInfoResponse,
  SubscriptionPlansResponse,
  SubscriptionUsageResponse
} from '../common/api-types';

function requireConvexClient() {
  if (!convexClient) {
    throw new Error('Convex client is not configured');
  }

  return convexClient;
}

export function toConvexSubscriptionPlan(
  plan: ChangeSubscriptionPlanRequest['plan']
): ConvexSubscriptionPlan {
  return plan.toUpperCase() as ConvexSubscriptionPlan;
}

export async function fetchSubscriptionPlans(): Promise<SubscriptionPlansResponse> {
  return (await requireConvexClient().query(
    convexApi.subscriptions.getPlans,
    {}
  )) as SubscriptionPlansResponse;
}

async function getSubscriptionInfoFn(): Promise<SubscriptionInfoResponse | null> {
  return (await requireConvexClient().query(
    convexApi.subscriptions.getForActiveClinic,
    {}
  )) as SubscriptionInfoResponse | null;
}

async function getSubscriptionUsageFn(): Promise<SubscriptionUsageResponse> {
  return (await requireConvexClient().query(
    convexApi.subscriptions.getUsage,
    {}
  )) as SubscriptionUsageResponse;
}

async function changeSubscriptionPlanFn(
  body: ChangeSubscriptionPlanRequest
): Promise<ChangeSubscriptionPlanResponse> {
  return (await requireConvexClient().mutation(
    convexApi.subscriptions.changePlan,
    {
      clinicId: body.clinicId,
      plan: toConvexSubscriptionPlan(body.plan)
    }
  )) as ChangeSubscriptionPlanResponse;
}

async function cancelSubscriptionFn(
  body: CancelSubscriptionRequest
): Promise<CancelSubscriptionResponse> {
  return (await requireConvexClient().mutation(convexApi.subscriptions.cancel, {
    clinicId: body.clinicId
  })) as CancelSubscriptionResponse;
}

async function restoreSubscriptionFn(
  body: RestoreSubscriptionRequest
): Promise<RestoreSubscriptionResponse> {
  return (await requireConvexClient().mutation(
    convexApi.subscriptions.restore,
    {
      clinicId: body.clinicId
    }
  )) as RestoreSubscriptionResponse;
}

export const functions = {
  changeSubscriptionPlan: changeSubscriptionPlanFn,
  cancelSubscription: cancelSubscriptionFn,
  restoreSubscription: restoreSubscriptionFn,
  fetchSubscriptionPlans,
  getSubscriptionInfo: getSubscriptionInfoFn,
  getSubscriptionUsage: getSubscriptionUsageFn,
  getSubscriptionPlans: fetchSubscriptionPlans
};

export {
  changeSubscriptionPlanFn,
  cancelSubscriptionFn,
  restoreSubscriptionFn
};
