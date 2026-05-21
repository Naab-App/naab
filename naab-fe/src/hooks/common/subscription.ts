import { useMemo } from 'react';
import {
  type SubscriptionPlan,
  type SubscriptionStatus,
  type SubscriptionsQueryOptions,
  subscriptions as subscriptionHooks
} from '@/lib/convex/data/subscriptions';

type SubscriptionState = SubscriptionStatus | 'none';

interface SubscriptionSnapshot {
  id: string;
  plan: SubscriptionPlan;
  periodEnd: string | null;
  status: SubscriptionState;
  trialEnd: string | null;
  cancelAtPeriodEnd: boolean;
  stripeSubscriptionId: string | null;
}

type SubscriptionOverlayEligibility = Pick<
  SubscriptionResultHook,
  | 'isLoading'
  | 'isError'
  | 'status'
  | 'hasAccess'
  | 'isTrialing'
  | 'isTrialExpired'
>;

const INACTIVE_PLAN_STATUSES = new Set<SubscriptionState | null>([
  'none',
  'canceled'
]);

const MS_PER_DAY = 1000 * 60 * 60 * 24;

function isBlockingOverlayCandidate(
  subscription: SubscriptionOverlayEligibility
): boolean {
  return (
    !subscription.isLoading &&
    !subscription.isError &&
    subscription.status !== null &&
    !subscription.hasAccess
  );
}

export function isSubscriptionAccessBlocking(
  subscription: SubscriptionOverlayEligibility
): boolean {
  if (!isBlockingOverlayCandidate(subscription)) return false;
  if (subscription.isTrialing && subscription.isTrialExpired) return true;

  return subscription.status === 'none';
}

export function isSubscriptionEndedBlocking(
  subscription: SubscriptionOverlayEligibility
): boolean {
  if (!isBlockingOverlayCandidate(subscription)) return false;
  if (subscription.isTrialing && subscription.isTrialExpired) return false;

  return subscription.status !== 'none';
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

function daysRemaining(endDate: string | null | undefined): number | null {
  if (!endDate) return null;

  return Math.max(
    0,
    Math.ceil((new Date(endDate).getTime() - Date.now()) / MS_PER_DAY)
  );
}

function toDate(value: string | null | undefined): Date | null {
  return value ? new Date(value) : null;
}

export function useSubscription(
  organizationId?: string,
  options?: SubscriptionsQueryOptions
): SubscriptionResultHook {
  const { data, isLoading, isPending, isError } =
    subscriptionHooks.useGetActiveSubscription(options);

  return useMemo(() => {
    const status = (data?.status as SubscriptionState | undefined) ?? null;
    const plan =
      data?.plan && !INACTIVE_PLAN_STATUSES.has(status)
        ? (data.plan.toLowerCase() as SubscriptionPlan)
        : null;
    const billingReferenceId = data?.billingReferenceId ?? null;
    const hasAccess = data?.hasAccess ?? false;
    const isTrialExpired = data?.isTrialExpired ?? false;
    const isTrialing = status === 'trialing';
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

    return {
      subscription,
      isLoading: isLoading || isPending,
      isError,
      status,
      plan,
      isActive: status === 'active',
      isTrialing,
      isPastDue: status === 'past_due',
      isCanceled: status === 'canceled',
      isTrialExpired,
      cancelAtPeriodEnd: subscription?.cancelAtPeriodEnd ?? false,
      trialDaysRemaining:
        isTrialing && !isTrialExpired
          ? daysRemaining(subscription?.trialEnd)
          : null,
      periodEnd: toDate(subscription?.periodEnd),
      trialEnd: toDate(subscription?.trialEnd),
      hasAccess,
      billingReferenceId,
      refetch: () => {}
    };
  }, [data, isError, isLoading, isPending, organizationId]);
}
