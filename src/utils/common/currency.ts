const CURRENCY_SYMBOL = '₪';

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

  return `${CURRENCY_SYMBOL}${numericAmount.toLocaleString('en-IL', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2
  })}`;
}

export function formatCurrencyFromMinorUnits(amountInAgorot: number): string {
  return formatCurrency(amountInAgorot / 100);
}
