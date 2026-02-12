export const SUPPORTED_CLINIC_CURRENCIES = ['ILS', 'USD'] as const;

export type SupportedClinicCurrency =
  (typeof SUPPORTED_CLINIC_CURRENCIES)[number];

export const DEFAULT_CLINIC_CONVERSION_BASE_AMOUNT = '100';

export const CLINIC_CURRENCY_FALLBACK_RATES: Record<
  SupportedClinicCurrency,
  number
> = {
  ILS: 1,
  USD: 0.27
};

export const USD_RECOMMENDATION_BUFFER = 0.02;
export const USD_RECOMMENDATION_ROUNDING_STEP = 0.5;

export function isSupportedClinicCurrency(
  value: string
): value is SupportedClinicCurrency {
  return SUPPORTED_CLINIC_CURRENCIES.includes(value as SupportedClinicCurrency);
}
