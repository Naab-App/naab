import { resolveLocale } from '@/integrations/i18n/config';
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

export function formatCurrencyFromMinorUnits(
  amountInMinorUnits: number
): string {
  return formatCurrency(amountInMinorUnits / 100);
}

export function formatCompactCurrency(amount: number): string {
  const convertedAmount = applyOptimisticCurrencyConversion(amount);
  const symbol = getCurrencySymbol();

  if (convertedAmount === 0) {
    return `${symbol}0`;
  }

  const parts = COMPACT_NUMBER_FORMATTER.formatToParts(convertedAmount);
  const numberPart = parts
    .filter((part) => part.type !== 'compact')
    .map((part) => part.value)
    .join('');
  const compactPart =
    parts.find((part) => part.type === 'compact')?.value.toLowerCase() ?? '';

  return `${symbol}${numberPart}${compactPart}`;
}

export function formatCurrencyText(
  amount: number,
  options?: {
    language?: string;
    isRtl?: boolean;
    locale?: string;
    code?: string;
    rtlCurrencyFirst?: boolean;
  }
): string {
  const convertedAmount = applyOptimisticCurrencyConversion(amount);
  const locale = options?.locale ?? getCurrencyLocale();
  const code = (options?.code ??
    getCurrencyCode()) as keyof typeof CURRENCY_TEXT_LABELS;
  const language = resolveLocale(options?.language ?? 'en') as 'ar' | 'en';
  const isRtl = options?.isRtl ?? false;
  const rtlCurrencyFirst = options?.rtlCurrencyFirst ?? isRtl;
  const label = CURRENCY_TEXT_LABELS[code][language];
  const localizedAmount = convertedAmount.toLocaleString(locale, {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2
  });

  return rtlCurrencyFirst
    ? `${label} ${localizedAmount}`
    : `${localizedAmount} ${label}`;
}
