const DEFAULT_CURRENCY = 'ILS';
const DEFAULT_CURRENCY_SYMBOL = '\u20AA';
const DEFAULT_CURRENCY_LOCALE = 'en-IL';

const COMPACT_NUMBER_FORMATTER = new Intl.NumberFormat('en', {
  notation: 'compact',
  maximumFractionDigits: 1
});

export function getCurrencySymbol(): string {
  return DEFAULT_CURRENCY_SYMBOL;
}

export function getCurrencyCode(): typeof DEFAULT_CURRENCY {
  return DEFAULT_CURRENCY;
}

export function getCurrencyLocale(): string {
  return DEFAULT_CURRENCY_LOCALE;
}

export function parseNumeric(
  value: string | number | null | undefined
): number {
  if (value === null || value === undefined) return 0;
  if (typeof value === 'number') return value;
  const parsed = parseFloat(value);

  return Number.isFinite(parsed) ? parsed : 0;
}

export function formatCurrency(amount: number | string): string {
  return `${getCurrencySymbol()}${formatCurrencyAmountOnly(amount)}`;
}

function formatConvertedCurrencyAmount(
  amount: number | string,
  locale = getCurrencyLocale()
): string {
  return parseNumeric(amount).toLocaleString(locale, {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2
  });
}

export function formatCurrencyAmountOnly(amount: number | string): string {
  return formatConvertedCurrencyAmount(amount);
}

export function formatCompactCurrency(amount: number): string {
  const symbol = getCurrencySymbol();

  if (amount === 0) {
    return `${symbol}0`;
  }

  const parts = COMPACT_NUMBER_FORMATTER.formatToParts(amount);
  const numberPart = parts
    .filter((part) => part.type !== 'compact')
    .map((part) => part.value)
    .join('');
  const compactPart =
    parts.find((part) => part.type === 'compact')?.value.toLowerCase() ?? '';

  return `${symbol}${numberPart}${compactPart}`;
}
