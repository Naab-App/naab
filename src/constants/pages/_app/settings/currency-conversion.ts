export const SUPPORTED_CLINIC_CURRENCIES = ['ILS', 'USD'] as const;

export type SupportedClinicCurrency =
  (typeof SUPPORTED_CLINIC_CURRENCIES)[number];

export const ORIGINAL_CLINIC_CURRENCY: SupportedClinicCurrency = 'ILS';

export const TARGET_CLINIC_CURRENCIES: SupportedClinicCurrency[] =
  SUPPORTED_CLINIC_CURRENCIES.filter(
    (currency) => currency !== ORIGINAL_CLINIC_CURRENCY
  );

export const DEFAULT_TARGET_CLINIC_CURRENCY: SupportedClinicCurrency =
  TARGET_CLINIC_CURRENCIES[0] ?? ORIGINAL_CLINIC_CURRENCY;

export const DEFAULT_CLINIC_CONVERSION_BASE_AMOUNT = '10';

export const CLINIC_CURRENCY_FALLBACK_RATES: Record<
  SupportedClinicCurrency,
  number
> = {
  ILS: 1,
  USD: 0.3251
};

export function isSupportedClinicCurrency(
  value: string
): value is SupportedClinicCurrency {
  return SUPPORTED_CLINIC_CURRENCIES.includes(value as SupportedClinicCurrency);
}
