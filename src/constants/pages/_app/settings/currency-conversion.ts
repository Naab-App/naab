export const SUPPORTED_CLINIC_CURRENCIES = ['ILS', 'USD'] as const;

export type SupportedClinicCurrency =
  (typeof SUPPORTED_CLINIC_CURRENCIES)[number];

export type CurrencyConversionStatus =
  | 'pending'
  | 'processing'
  | 'completed'
  | 'failed';

export interface ActiveClinicCurrencyConversion {
  conversionId: string;
  sourceCurrency: SupportedClinicCurrency;
  targetCurrency: SupportedClinicCurrency;
  rate: string;
  status: CurrencyConversionStatus;
}

interface CurrencyConversionBatchLike {
  id: string;
  fromCurrency: string;
  toCurrency: string;
  rate: string;
  status: string;
}

const DECIMAL_STRING_REGEX = /^\d+(\.\d+)?$/;
const MAX_PRECISION = 30;
const MAX_SCALE = 12;

export const CLINIC_CURRENCY_CONVERSION_PREVIEW_BASE_AMOUNT = 100;

export function isSupportedClinicCurrency(
  value: string
): value is SupportedClinicCurrency {
  return SUPPORTED_CLINIC_CURRENCIES.includes(value as SupportedClinicCurrency);
}

export function isCurrencyConversionStatus(
  value: string
): value is CurrencyConversionStatus {
  return (
    value === 'pending' ||
    value === 'processing' ||
    value === 'completed' ||
    value === 'failed'
  );
}

export function isCurrencyConversionActiveStatus(
  status: CurrencyConversionStatus
): boolean {
  return status === 'pending' || status === 'processing';
}

export function isValidCurrencyConversionRate(value: string): boolean {
  if (!DECIMAL_STRING_REGEX.test(value)) {
    return false;
  }

  const numericValue = Number(value);
  if (!Number.isFinite(numericValue) || numericValue <= 0) {
    return false;
  }

  const [integerPart = '0', decimalPart = ''] = value.split('.');
  const precision = integerPart.length + decimalPart.length;

  return precision <= MAX_PRECISION && decimalPart.length <= MAX_SCALE;
}

export function getOppositeClinicCurrency(
  currency: SupportedClinicCurrency
): SupportedClinicCurrency {
  return currency === 'ILS' ? 'USD' : 'ILS';
}

export function calculateConvertedAmount(amount: number, rate: string): number {
  const numericRate = Number(rate);

  if (!Number.isFinite(amount) || !Number.isFinite(numericRate)) {
    return amount;
  }

  return amount * numericRate;
}

export function mapBatchToActiveClinicCurrencyConversion(
  batch: CurrencyConversionBatchLike | null | undefined
): ActiveClinicCurrencyConversion | null {
  if (!batch) {
    return null;
  }

  if (
    !isSupportedClinicCurrency(batch.fromCurrency) ||
    !isSupportedClinicCurrency(batch.toCurrency) ||
    !isCurrencyConversionStatus(batch.status)
  ) {
    return null;
  }

  return {
    conversionId: batch.id,
    sourceCurrency: batch.fromCurrency,
    targetCurrency: batch.toCurrency,
    rate: batch.rate,
    status: batch.status,
  };
}
