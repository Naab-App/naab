import { pickBucket, type CashFlowPeriodBucket } from "./periods";

export function accumulateCashFlowPayments(
  periods: CashFlowPeriodBucket[],
  entries: Iterable<{
    paidAt: number;
    effectiveAmount: number;
    invoiceDeletedAt?: number;
  }>,
  commissionFraction: number,
): Map<string, number> {
  const byPeriod = new Map<string, number>();
  for (const entry of entries) {
    if (entry.invoiceDeletedAt !== undefined || entry.effectiveAmount <= 0) {
      continue;
    }
    const bucket = pickBucket(periods, entry.paidAt);
    if (!bucket) continue;
    const key = bucket.periodStart;
    byPeriod.set(
      key,
      (byPeriod.get(key) ?? 0) + entry.effectiveAmount * commissionFraction,
    );
  }
  return byPeriod;
}

export function toCashFlowResponse(
  periods: CashFlowPeriodBucket[],
  byPeriod: Map<string, number>,
) {
  let total = 0;
  const data = periods.map(({ periodStart, periodEnd, label }) => {
    const amount = byPeriod.get(periodStart) ?? 0;
    total += amount;
    return { periodStart, periodEnd, label, amount, expense: 0 };
  });
  return { data, total, totalExpense: 0 };
}
