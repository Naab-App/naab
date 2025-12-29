import { useMemo } from 'react';

import { subscriptions } from '@/api/subscriptions';
import type {
  Subscription,
  SubscriptionPlan,
  SubscriptionStatus
} from '@/api/subscriptions/types';

export type UseSubscriptionResult = {
  subscription: Subscription | null;
  isLoading: boolean;
  isError: boolean;
  status: SubscriptionStatus | null;
  plan: SubscriptionPlan | null;
  isActive: boolean;
  isTrialing: boolean;
  isPastDue: boolean;
  isCanceled: boolean;
  cancelAtPeriodEnd: boolean;
  trialDaysRemaining: number | null;
  periodEnd: Date | null;
  trialEnd: Date | null;
  hasAccess: boolean;
  refetch: () => void;
};

function calculateDaysRemaining(endDate: string | undefined): number | null {
  if (!endDate) return null;
  const end = new Date(endDate);
  const now = new Date();
  const diffTime = end.getTime() - now.getTime();
  const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
  return Math.max(0, diffDays);
}

export function useSubscription(organizationId?: string): UseSubscriptionResult {
  const { data, isLoading, isError, refetch } =
    subscriptions.useListSubscriptions(organizationId);

  return useMemo(() => {
    const subscriptionList = data as Subscription[] | undefined;
    const subscription = subscriptionList?.[0] ?? null;

    const status = (subscription?.status as SubscriptionStatus) ?? null;
    // Normalize plan to lowercase since backend returns UPPERCASE but frontend uses lowercase
    const plan = subscription?.plan
      ? ((subscription.plan.toLowerCase()) as SubscriptionPlan)
      : null;

    const isActive = status === 'active';
    const isTrialing = status === 'trialing';
    const isPastDue = status === 'past_due';
    const isCanceled = status === 'canceled';
    const cancelAtPeriodEnd = subscription?.cancelAtPeriodEnd ?? false;

    const trialDaysRemaining = isTrialing
      ? calculateDaysRemaining(subscription?.trialEnd)
      : null;

    const periodEnd = subscription?.periodEnd
      ? new Date(subscription.periodEnd)
      : null;

    const trialEnd = subscription?.trialEnd
      ? new Date(subscription.trialEnd)
      : null;

    const hasAccess =
      isActive || (isTrialing && (trialDaysRemaining ?? 0) > 0);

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
      cancelAtPeriodEnd,
      trialDaysRemaining,
      periodEnd,
      trialEnd,
      hasAccess,
      refetch
    };
  }, [data, isLoading, isError, refetch]);
}
