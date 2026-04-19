import { calculateConvertedAmount } from '@/constants/pages/_app/settings/currency-conversion';
import {
  getActiveCurrencyConversion,
  getCurrencyCode,
  getCurrencyLocale,
  getCurrencySymbol
} from '@/stores/currency';

export { getCurrencyCode, getCurrencyLocale, getCurrencySymbol };

const COMPACT_NUMBER_FORMATTER = new Intl.NumberFormat('en', {
  notation: 'compact',
  maximumFractionDigits: 1
});
const CURRENCY_TEXT_LABELS = {
  ILS: {
    ar: '\u0634\u064a\u0643\u0644',
    en: 'ILS'
  },
  USD: {
    ar: '\u062f\u0648\u0644\u0627\u0631',
    en: 'USD'
  }
} as const;

export function parseNumeric(
  value: string | number | null | undefined
): number {
  if (value === null || value === undefined) return 0;
  if (typeof value === 'number') return value;
  const parsed = parseFloat(value);

  return Number.isFinite(parsed) ? parsed : 0;
}

export function applyOptimisticCurrencyConversion(
  amount: number | string | null | undefined
): number {
  const numericAmount = parseNumeric(amount);
  const activeConversion = getActiveCurrencyConversion();

  if (!activeConversion) {
    return numericAmount;
  }

  return calculateConvertedAmount(numericAmount, activeConversion.rate);
}

export function formatCurrency(amount: number | string): string {
  const convertedAmount = applyOptimisticCurrencyConversion(amount);
  const symbol = getCurrencySymbol();
  const locale = getCurrencyLocale();

  return `${symbol}${convertedAmount.toLocaleString(locale, {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2
  })}`;
}

/** Same amount formatting as {@link formatCurrency} but without the currency symbol. */
export function formatCurrencyAmountOnly(amount: number | string): string {
  const convertedAmount = applyOptimisticCurrencyConversion(amount);
  const locale = getCurrencyLocale();

  return convertedAmount.toLocaleString(locale, {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2
  });
}
