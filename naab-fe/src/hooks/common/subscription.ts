import { useMemo } from 'react';
import {
  type SubscriptionPlan,
  type SubscriptionStatus,
  type SubscriptionsQueryOptions,
  subscriptions as subscriptionHooks
} from '@/lib/convex/data/subscriptions';

export type SubscriptionState = SubscriptionStatus | 'none';

export interface SubscriptionSnapshot {
  id: string;
  plan: SubscriptionPlan;
  periodEnd: string | null;
  status: SubscriptionState;
  trialEnd: string | null;
  cancelAtPeriodEnd: boolean;
  stripeSubscriptionId: string | null;
}

/** Shared fields for overlay eligibility (avoids importing the full hook type in guards). */
export type SubscriptionOverlayEligibility = Pick<
  SubscriptionResultHook,
  | 'isLoading'
  | 'isError'
  | 'status'
  | 'hasAccess'
  | 'isTrialing'
  | 'isTrialExpired'
>;

export function isSubscriptionAccessBlocking(
  subscription: SubscriptionOverlayEligibility
): boolean {
  if (
    subscription.isLoading ||
    subscription.isError ||
    subscription.status === null
  ) {
    return false;
  }
  if (subscription.hasAccess) {
    return false;
  }
  if (subscription.isTrialing && subscription.isTrialExpired) {
    return true;
  }
  if (subscription.status === 'none') {
    return true;
  }

  return false;
}

export function isSubscriptionEndedBlocking(
  subscription: SubscriptionOverlayEligibility
): boolean {
  if (
    subscription.isLoading ||
    subscription.isError ||
    subscription.status === null
  ) {
    return false;
  }
  if (subscription.hasAccess) {
    return false;
  }
  if (subscription.isTrialing && subscription.isTrialExpired) {
    return false;
  }
  if (subscription.status === 'none') {
    return false;
  }

  return true;
}

export interface SubscriptionResultHook {
  subscription: SubscriptionSnapshot | null;
  isLoading: boolean;
  isError: boolean;
  status: SubscriptionState | null;
  plan: SubscriptionPlan | null;
  isActive: boolean;
  isTrialing: boolean;
  isPastDue: boolean;
  isCanceled: boolean;
  isTrialExpired: boolean;
  cancelAtPeriodEnd: boolean;
  trialDaysRemaining: number | null;
  periodEnd: Date | null;
  trialEnd: Date | null;
  hasAccess: boolean;
  billingReferenceId: string | null;
  refetch: () => void;
}

function calculateDaysRemaining(
  endDate: string | null | undefined
): number | null {
  if (!endDate) return null;
  const end = new Date(endDate);
  const now = new Date();
  const diffTime = end.getTime() - now.getTime();
  const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));

  return Math.max(0, diffDays);
}

export function useSubscription(
  organizationId?: string,
  options?: SubscriptionsQueryOptions
): SubscriptionResultHook {
  const subscriptionQuery = subscriptionHooks.useGetActiveSubscription(options);
  const data = subscriptionQuery.data;
  const isLoading = subscriptionQuery.isLoading || subscriptionQuery.isPending;
  const isError = subscriptionQuery.isError;

  return useMemo(() => {
    const status = (data?.status as SubscriptionState | undefined) ?? null;
    const plan =
      data?.plan && status !== 'none' && status !== 'canceled'
        ? (data.plan.toLowerCase() as SubscriptionPlan)
        : null;
    const billingReferenceId = data?.billingReferenceId ?? null;
    const subscription =
      data && status && status !== 'none' && plan
        ? {
            id:
              billingReferenceId ??
              data.stripeSubscriptionId ??
              `subscription-${organizationId ?? 'unknown'}`,
            plan,
            periodEnd: data.periodEnd ?? data.trialEnd,
            status,
            trialEnd: data.trialEnd,
            cancelAtPeriodEnd: data.cancelAtPeriodEnd,
            stripeSubscriptionId: data.stripeSubscriptionId ?? null
          }
        : null;

    const isActive = status === 'active';
    const isTrialing = status === 'trialing';
    const isPastDue = status === 'past_due';
    const isCanceled = status === 'canceled';
    const isTrialExpired = data?.isTrialExpired ?? false;
    const cancelAtPeriodEnd = subscription?.cancelAtPeriodEnd ?? false;

    const trialDaysRemaining =
      isTrialing && !isTrialExpired
        ? calculateDaysRemaining(subscription?.trialEnd)
        : null;

    const periodEnd = subscription?.periodEnd
      ? new Date(subscription.periodEnd)
      : null;

    const trialEnd = subscription?.trialEnd
      ? new Date(subscription.trialEnd)
      : null;

    const hasAccess = data?.hasAccess ?? false;

    return {
      subscription,
      isLoading,
      isError,
      status,
      plan,
      isActive,
      isTrialing,
      isPastDue,
      isCanceled,
      isTrialExpired,
      cancelAtPeriodEnd,
      trialDaysRemaining,
      periodEnd,
      trialEnd,
      hasAccess,
      billingReferenceId,
      refetch: () => {}
    };
  }, [data, isError, isLoading, organizationId]);
}
