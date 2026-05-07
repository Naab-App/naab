import type { UnbrandConvexIds } from '@/lib/convex/ids';
import type { api } from '@convex-be/_generated/api';
import type { FunctionArgs, FunctionReturnType } from 'convex/server';

export type SubscriptionInfoResponse = FunctionReturnType<
  typeof api.subscriptions.getForClinic
>;
export type ActiveSubscriptionInfoResponse = FunctionReturnType<
  typeof api.subscriptions.getForActiveClinic
>;
export type SubscriptionInfo = NonNullable<SubscriptionInfoResponse>;
export type SubscriptionStatus = SubscriptionInfo['status'];
export type ConvexSubscriptionPlan = SubscriptionInfo['plan'];
export type SubscriptionPlan = Lowercase<ConvexSubscriptionPlan>;

export type SubscriptionPlansResponse = FunctionReturnType<
  typeof api.subscriptions.getPlans
>;
export type SubscriptionPlanItem = SubscriptionPlansResponse['plans'][number];
export type GetSubscriptionPlansQueryParams = UnbrandConvexIds<
  FunctionArgs<typeof api.subscriptions.getPlans>
>;

export type StartSubscriptionTrialRequest = UnbrandConvexIds<
  FunctionArgs<typeof api.subscriptions.startTrial>
>;
export type StartSubscriptionTrialResponse = FunctionReturnType<
  typeof api.subscriptions.startTrial
>;

export type ChangeSubscriptionPlanRequest = UnbrandConvexIds<
  FunctionArgs<typeof api.subscriptions.changePlan>
>;
export type ChangeSubscriptionPlanResponse = FunctionReturnType<
  typeof api.subscriptions.changePlan
>;

export type CancelSubscriptionRequest = UnbrandConvexIds<
  FunctionArgs<typeof api.subscriptions.cancel>
>;
export type CancelSubscriptionResponse = FunctionReturnType<
  typeof api.subscriptions.cancel
>;

export type RestoreSubscriptionRequest = UnbrandConvexIds<
  FunctionArgs<typeof api.subscriptions.restore>
>;
export type RestoreSubscriptionResponse = FunctionReturnType<
  typeof api.subscriptions.restore
>;

export type AdminActivateClinicPlanRequest = UnbrandConvexIds<
  FunctionArgs<typeof api.subscriptions.adminActivatePlan>
>;
export type AdminActivateClinicPlanResponse = FunctionReturnType<
  typeof api.subscriptions.adminActivatePlan
>;

export type AdminExtendUserTrialRequest = UnbrandConvexIds<
  FunctionArgs<typeof api.subscriptions.adminExtendUserTrial>
>;
export type AdminExtendUserTrialResponse = FunctionReturnType<
  typeof api.subscriptions.adminExtendUserTrial
>;

export type AdminEndUserTrialRequest = UnbrandConvexIds<
  FunctionArgs<typeof api.subscriptions.adminEndUserTrial>
>;
export type AdminEndUserTrialResponse = FunctionReturnType<
  typeof api.subscriptions.adminEndUserTrial
>;

export type AdminSetUserSubscriptionEndedRequest = UnbrandConvexIds<
  FunctionArgs<typeof api.subscriptions.adminSetUserSubscriptionEnded>
>;
export type AdminSetUserSubscriptionEndedResponse = FunctionReturnType<
  typeof api.subscriptions.adminSetUserSubscriptionEnded
>;

export interface SubscriptionsQueryOptions {
  enabled?: boolean;
}
