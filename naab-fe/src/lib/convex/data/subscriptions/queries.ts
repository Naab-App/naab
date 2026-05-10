import { api as convexApi } from '@/lib/convex/api';
import { makeConvexQuery } from '@/lib/convex/query-options';

const subscriptionPlansIds = {
  clinicId: 'clinics'
} as const;

export const queries = {
  active: makeConvexQuery(convexApi.subscriptions.getForActiveClinic),

  clinic: makeConvexQuery(convexApi.subscriptions.getForClinic),

  plans: makeConvexQuery(convexApi.subscriptions.getPlans, {
    ids: subscriptionPlansIds
  })
};

export const toActiveSubscriptionRequestArgs = queries.active.args;
export const toClinicSubscriptionRequestArgs = queries.clinic.args;
export const toSubscriptionPlansRequestArgs = queries.plans.args;
