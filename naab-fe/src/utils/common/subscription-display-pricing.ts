import type {
  SubscriptionPlanDisplayAmounts,
  SubscriptionPlanId
} from '@/@types/common/utils/subscription-display-pricing';
import { getCurrencySymbol } from '@/utils/common/currency';

const ILS_AMOUNTS: Record<SubscriptionPlanId, SubscriptionPlanDisplayAmounts> = {
  starter: { annualPerMonth: 80, monthlyPerMonth: 100 },
  professional: { annualPerMonth: 130, monthlyPerMonth: 150 },
  enterprise: { annualPerMonth: 230, monthlyPerMonth: 250 }
};

export function getSubscriptionPlanDisplayAmounts(
  planId: string
): SubscriptionPlanDisplayAmounts {
  return (
    ILS_AMOUNTS[planId.toLowerCase() as SubscriptionPlanId] ??
    ILS_AMOUNTS.starter
  );
}

export function formatSubscriptionPlanPrice(amount: number): string {
  return `${getCurrencySymbol()}${amount}`;
}
