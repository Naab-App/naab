const CURRENCY_SYMBOL = '₪';

/**
 * Format amount already in major units (shekels) for display.
 * Use this for invoice amounts, treatment plan costs, payments, etc.
 * @param amount - Amount in shekels (major units)
 * @returns Formatted string like "₪50.00"
 */
export function formatCurrency(amount: number): string {
  return `${CURRENCY_SYMBOL}${amount.toLocaleString('en-IL', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2
  })}`;
}

/**
 * Format amount from minor units (agorot) to display.
 * Use this for API endpoints that return amounts in agorot/cents,
 * such as /api/v1/dashboard/sales-stats.
 * @param amountInAgorot - Amount in agorot (minor units, 100 agorot = 1 shekel)
 * @returns Formatted string like "₪50.00"
 */
export function formatCurrencyFromMinorUnits(amountInAgorot: number): string {
  return formatCurrency(amountInAgorot / 100);
}
