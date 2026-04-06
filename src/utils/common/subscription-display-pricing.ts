import type { ClinicCurrency } from '@/stores/currency';

type SubscriptionPlanId = 'starter' | 'professional' | 'enterprise';

export interface SubscriptionPlanDisplayAmounts {
  annualPerMonth: number;
  monthlyPerMonth: number;
}

const USD_AMOUNTS: Record<SubscriptionPlanId, SubscriptionPlanDisplayAmounts> =
  {
    starter: { annualPerMonth: 99, monthlyPerMonth: 119 },
    professional: { annualPerMonth: 199, monthlyPerMonth: 239 },
    enterprise: { annualPerMonth: 399, monthlyPerMonth: 449 }
  };

const ILS_AMOUNTS: Record<SubscriptionPlanId, SubscriptionPlanDisplayAmounts> =
  {
    starter: { annualPerMonth: 299, monthlyPerMonth: 349 },
    professional: { annualPerMonth: 599, monthlyPerMonth: 649 },
    enterprise: { annualPerMonth: 1249, monthlyPerMonth: 1499 }
  };

const BY_CURRENCY: Record<
  ClinicCurrency,
  Record<SubscriptionPlanId, SubscriptionPlanDisplayAmounts>
> = {
  USD: USD_AMOUNTS,
  ILS: ILS_AMOUNTS
};

export function resolveClinicCurrencyForSubscriptionDisplay(
  currency: ClinicCurrency | undefined
): ClinicCurrency {
  return currency === 'ILS' ? 'ILS' : 'USD';
}

export function getSubscriptionPlanDisplayAmounts(
  planId: string,
  currency: ClinicCurrency | undefined
): SubscriptionPlanDisplayAmounts {
  const resolved = resolveClinicCurrencyForSubscriptionDisplay(currency);
  const key = planId.toLowerCase() as SubscriptionPlanId;
  const row = BY_CURRENCY[resolved][key];

  return row ?? BY_CURRENCY.USD.starter;
}

export function formatSubscriptionPlanPrice(
  amount: number,
  currency: ClinicCurrency
): string {
  const symbol = currency === 'ILS' ? '\u20AA' : '$';

  return `${symbol}${amount}`;
}
