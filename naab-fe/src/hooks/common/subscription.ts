import { useMemo } from 'react';
import {
  type ActiveSubscriptionInfoResponse,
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

const INACTIVE_PLAN_STATUSES = new Set<SubscriptionState>(['none', 'canceled']);
const MS_PER_DAY = 86_400_000;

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
}

type SubscriptionOverlayState = Pick<
  SubscriptionResultHook,
  | 'isLoading'
  | 'isError'
  | 'status'
  | 'hasAccess'
  | 'isTrialing'
  | 'isTrialExpired'
>;

function canEvaluateBlockingOverlay(
  subscription: SubscriptionOverlayState
): boolean {
  return (
    !subscription.isLoading &&
    !subscription.isError &&
    subscription.status !== null &&
    !subscription.hasAccess
  );
}

export function isSubscriptionAccessBlocking(
  subscription: SubscriptionOverlayState
): boolean {
  if (!canEvaluateBlockingOverlay(subscription)) return false;

  return (
    (subscription.isTrialing && subscription.isTrialExpired) ||
    subscription.status === 'none'
  );
}

export function isSubscriptionEndedBlocking(
  subscription: SubscriptionOverlayState
): boolean {
  if (!canEvaluateBlockingOverlay(subscription)) return false;
  if (subscription.isTrialing && subscription.isTrialExpired) return false;

  return subscription.status !== 'none';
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

function mapActiveSubscription(
  data: ActiveSubscriptionInfoResponse | undefined,
  query: { isLoading: boolean; isPending: boolean; isError: boolean }
): SubscriptionResultHook {
  const status = (data?.status as SubscriptionState | undefined) ?? null;
  const plan =
    data?.plan && status && !INACTIVE_PLAN_STATUSES.has(status)
      ? (data.plan.toLowerCase() as SubscriptionPlan)
      : null;
  const hasAccess = data?.hasAccess ?? false;
  const isTrialExpired = data?.isTrialExpired ?? false;
  const isTrialing = status === 'trialing';
  const subscription =
    data && status && status !== 'none' && plan
      ? {
          id:
            data.billingReferenceId ??
            data.stripeSubscriptionId ??
            'subscription-unknown',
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
    isLoading: query.isLoading || query.isPending,
    isError: query.isError,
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
    billingReferenceId: data?.billingReferenceId ?? null
  };
}

export function useSubscription(
  options?: SubscriptionsQueryOptions
): SubscriptionResultHook {
  const { data, isLoading, isPending, isError } =
    subscriptionHooks.useGetActiveSubscription(options);

  return useMemo(
    () => mapActiveSubscription(data, { isLoading, isPending, isError }),
    [data, isError, isLoading, isPending]
  );
}
