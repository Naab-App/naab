import type {
  SubscriptionPlanDisplayAmounts,
  SubscriptionPlanId
} from '@/@types/common/utils/subscription-display-pricing';

export type { SubscriptionPlanDisplayAmounts } from '@/@types/common/utils/subscription-display-pricing';

const ILS_AMOUNTS: Record<SubscriptionPlanId, SubscriptionPlanDisplayAmounts> =
  {
    starter: { annualPerMonth: 299, monthlyPerMonth: 349 },
    professional: { annualPerMonth: 599, monthlyPerMonth: 649 },
    enterprise: { annualPerMonth: 1249, monthlyPerMonth: 1499 }
  };

export function getSubscriptionPlanDisplayAmounts(
  planId: string
): SubscriptionPlanDisplayAmounts {
  const key = planId.toLowerCase() as SubscriptionPlanId;
  const row = ILS_AMOUNTS[key];

  return row ?? ILS_AMOUNTS.starter;
}

export function formatSubscriptionPlanPrice(amount: number): string {
  return `\u20AA${amount}`;
}
