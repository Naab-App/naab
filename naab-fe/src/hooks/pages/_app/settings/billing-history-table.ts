import { useMemo } from 'react';
import type { BillingPlanId } from '@/@types/pages/_app/settings';
import { ReceiptIcon } from '@phosphor-icons/react';
import type { TFunction } from 'i18next';
import type { SubscriptionResultHook } from '@/hooks/common/subscription';
import {
  buildBillingHistoryColumns,
  type BillingHistorySubscriptionInfo
} from '@/hooks/pages/_app/settings/billing-history-table-columns';

interface I18nLike {
  language: string;
}

interface BillingHistoryTablePropsHook {
  t: TFunction;
  i18n: I18nLike;
  subscriptionData: SubscriptionResultHook;
}

function normalizeSubscriptionStatus(
  status: SubscriptionResultHook['status']
): BillingHistorySubscriptionInfo['status'] {
  if (
    status === 'active' ||
    status === 'trialing' ||
    status === 'past_due' ||
    status === 'canceled'
  ) {
    return status;
  }

  return 'inactive';
}

function buildSubscriptionInfo(
  subscriptionData: SubscriptionResultHook
): BillingHistorySubscriptionInfo | null {
  if (!subscriptionData.subscription || !subscriptionData.plan) {
    return null;
  }

  const plan = (subscriptionData.plan ?? 'starter') as BillingPlanId;

  return {
    id: subscriptionData.subscription.id ?? plan,
    plan,
    periodEnd: subscriptionData.subscription.periodEnd,
    status: normalizeSubscriptionStatus(subscriptionData.status)
  };
}

export function useBillingHistoryTable(props: BillingHistoryTablePropsHook) {
  const subscriptionInfo = buildSubscriptionInfo(props.subscriptionData);
  const data = subscriptionInfo ? [subscriptionInfo] : [];

  const columns = useMemo(
    () =>
      buildBillingHistoryColumns({
        t: props.t,
        i18n: props.i18n
      }),
    [props.i18n, props.t]
  );

  const labels = {
    entriesKey: 'settings.billing.history.subscriptions',
    entriesIcon: ReceiptIcon,
    documentsKey: 'settings.billing.history.subscriptionsDocuments',
    emptyTitle: props.t('settings.billing.history.emptyTitle'),
    emptyDescription: props.t('settings.billing.history.emptyDescription'),
    emptyIcon: ReceiptIcon
  };

  return {
    columns,
    data,
    action: undefined,
    labels
  };
}
