import type {
  SubscriptionPlanDisplayAmounts,
  SubscriptionPlanId
} from '@/@types/common/utils/subscription-display-pricing';

export type { SubscriptionPlanDisplayAmounts } from '@/@types/common/utils/subscription-display-pricing';

const ILS_AMOUNTS: Record<SubscriptionPlanId, SubscriptionPlanDisplayAmounts> =
  {
    starter: { annualPerMonth: 80, monthlyPerMonth: 100 },
    professional: { annualPerMonth: 130, monthlyPerMonth: 150 },
    enterprise: { annualPerMonth: 230, monthlyPerMonth: 250 }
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
