import {
  getCurrencyCode,
  getCurrencyLocale,
  getCurrencySymbol
} from '@/stores/currency';

export { getCurrencySymbol, getCurrencyCode, getCurrencyLocale };

export function parseNumeric(
  value: string | number | null | undefined
): number {
  if (value === null || value === undefined) return 0;
  if (typeof value === 'number') return value;
  const parsed = parseFloat(value);

  return Number.isFinite(parsed) ? parsed : 0;
}

export function formatCurrency(amount: number | string): string {
  const numericAmount =
    typeof amount === 'string' ? parseNumeric(amount) : amount;
  const symbol = getCurrencySymbol();
  const locale = getCurrencyLocale();

  return `${symbol}${numericAmount.toLocaleString(locale, {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2
  })}`;
}

export function formatCurrencyFromMinorUnits(
  amountInMinorUnits: number
): string {
  return formatCurrency(amountInMinorUnits / 100);
}
