import { useMemo } from 'react';
import type { SubscriptionPlan, SubscriptionStatus } from '@/lib/convex/api';
import { api as convexApi } from '@/lib/convex/api';
import { useQuery } from '@/lib/convex/convex-react-bindings';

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
  organizationId?: string
): SubscriptionResultHook {
  const data = useQuery(
    organizationId
      ? convexApi.subscriptions.getForClinic
      : convexApi.subscriptions.getForActiveClinic,
    organizationId ? { clinicId: organizationId } : {}
  );
  const isLoading = data === undefined;
  const isError = false;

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
    const cancelAtPeriodEnd = subscription?.cancelAtPeriodEnd ?? false;

    const trialDaysRemaining =
      isTrialing && !data?.isTrialExpired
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
