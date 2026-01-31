const CURRENCY_SYMBOL = '₪';

export function formatCurrency(amount: number): string {
  return `${CURRENCY_SYMBOL}${amount.toLocaleString('en-IL', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2
  })}`;
}

export function formatCurrencyFromMinorUnits(amountInAgorot: number): string {
  return formatCurrency(amountInAgorot / 100);
}
