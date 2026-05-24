import { DEFAULT_CURRENCY, type DefaultCurrency } from '@naab/shared/currency';
import { parseNumeric } from '@naab/shared/numbers';

export { parseNumeric };

const CURRENCY_SYMBOL = '\u20AA';
const CURRENCY_LOCALE = 'en-IL';
const AMOUNT_FORMAT: Intl.NumberFormatOptions = {
  minimumFractionDigits: 2,
  maximumFractionDigits: 2
};
const COMPACT_NUMBER_FORMATTER = new Intl.NumberFormat('en', {
  notation: 'compact',
  maximumFractionDigits: 1
});

export function getCurrencySymbol(): string {
  return CURRENCY_SYMBOL;
}

export function getCurrencyCode(): DefaultCurrency {
  return DEFAULT_CURRENCY;
}

export function getCurrencyLocale(): string {
  return CURRENCY_LOCALE;
}

export function formatCurrencyAmountOnly(amount: number | string): string {
  return parseNumeric(amount).toLocaleString(CURRENCY_LOCALE, AMOUNT_FORMAT);
}

export function formatCurrency(amount: number | string): string {
  return `${CURRENCY_SYMBOL}${formatCurrencyAmountOnly(amount)}`;
}

export function formatCompactCurrency(amount: number): string {
  if (amount === 0) {
    return `${CURRENCY_SYMBOL}0`;
  }
  const parts = COMPACT_NUMBER_FORMATTER.formatToParts(amount);
  let digits = '';
  let suffix = '';
  for (const part of parts) {
    if (part.type === 'compact') {
      suffix = part.value.toLowerCase();
    } else {
      digits += part.value;
    }
  }
  return `${CURRENCY_SYMBOL}${digits}${suffix}`;
}
