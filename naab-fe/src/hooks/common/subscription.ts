import { useMemo } from 'react';
import {
  type SubscriptionPlan,
  type SubscriptionStatus,
  type SubscriptionsQueryOptions,
  subscriptions as subscriptionHooks
} from '@/lib/convex/data/subscriptions';

interface SubscriptionSnapshot {
  id: string;
  plan: SubscriptionPlan;
  periodEnd: string | null;
  status: SubscriptionStatus;
  trialEnd: string | null;
  cancelAtPeriodEnd: boolean;
}

type OverlaySubscription = Pick<
  SubscriptionResultHook,
  | 'isLoading'
  | 'isError'
  | 'status'
  | 'hasAccess'
  | 'isTrialing'
  | 'isTrialExpired'
>;

const INACTIVE_PLAN_STATUSES = new Set<SubscriptionStatus>(['none', 'canceled']);
const MS_PER_DAY = 1000 * 60 * 60 * 24;

function isOverlayReady(subscription: OverlaySubscription): boolean {
  return (
    !subscription.isLoading &&
    !subscription.isError &&
    subscription.status !== null &&
    !subscription.hasAccess
  );
}

export function isSubscriptionAccessBlocking(
  subscription: OverlaySubscription
): boolean {
  if (!isOverlayReady(subscription)) return false;
  if (subscription.isTrialing && subscription.isTrialExpired) return true;

  return subscription.status === 'none';
}

export function isSubscriptionEndedBlocking(
  subscription: OverlaySubscription
): boolean {
  if (!isOverlayReady(subscription)) return false;
  if (subscription.isTrialing && subscription.isTrialExpired) return false;

  return subscription.status !== 'none';
}

export interface SubscriptionResultHook {
  subscription: SubscriptionSnapshot | null;
  isLoading: boolean;
  isError: boolean;
  status: SubscriptionStatus | null;
  plan: SubscriptionPlan | null;
  isActive: boolean;
  isTrialing: boolean;
  isTrialExpired: boolean;
  cancelAtPeriodEnd: boolean;
  trialDaysRemaining: number | null;
  hasAccess: boolean;
}

function daysRemaining(endDate: string | null | undefined): number | null {
  if (!endDate) return null;

  return Math.max(
    0,
    Math.ceil((new Date(endDate).getTime() - Date.now()) / MS_PER_DAY)
  );
}

function normalizePlan(
  plan: string | undefined,
  status: SubscriptionStatus | null
): SubscriptionPlan | null {
  if (!plan || !status || INACTIVE_PLAN_STATUSES.has(status)) {
    return null;
  }

  return plan.toLowerCase() as SubscriptionPlan;
}

export function useSubscription(
  options?: SubscriptionsQueryOptions
): SubscriptionResultHook {
  const { data, isLoading, isPending, isError } =
    subscriptionHooks.useGetActiveSubscription(options);

  return useMemo(() => {
    const status = data?.status ?? null;
    const plan = normalizePlan(data?.plan, status);
    const hasAccess = data?.hasAccess ?? false;
    const isTrialExpired = data?.isTrialExpired ?? false;
    const isTrialing = status === 'trialing';
    const subscription =
      data && status && status !== 'none' && plan
        ? {
            id: data.billingReferenceId ?? data.clinicId,
            plan,
            periodEnd: data.periodEnd ?? data.trialEnd,
            status,
            trialEnd: data.trialEnd,
            cancelAtPeriodEnd: data.cancelAtPeriodEnd
          }
        : null;

    return {
      subscription,
      isLoading: isLoading || isPending,
      isError,
      status,
      plan,
      isActive: status === 'active',
      isTrialing,
      isTrialExpired,
      cancelAtPeriodEnd: subscription?.cancelAtPeriodEnd ?? false,
      trialDaysRemaining:
        isTrialing && !isTrialExpired
          ? daysRemaining(subscription?.trialEnd)
          : null,
      hasAccess
    };
  }, [data, isError, isLoading, isPending]);
}
