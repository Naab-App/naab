import type { QueryClient } from '@tanstack/react-query';
import { dashboardKeys } from './keys';
import type {
  CashFlowResponse,
  DashboardInitResponse,
  DashboardStatsResponse,
  SalesStatsResponse
} from './types';
import { parseNumeric } from '@/utils/common/currency';

export function invalidateDashboardStats(queryClient: QueryClient): void {
  queryClient.invalidateQueries({ queryKey: dashboardKeys.stats() });
}

export function invalidatePopularTreatments(queryClient: QueryClient): void {
  queryClient.invalidateQueries({
    queryKey: dashboardKeys.popularTreatments()
  });
}

export function invalidateVisitorStats(
  queryClient: QueryClient,
  days?: number
): void {
  if (days !== undefined) {
    queryClient.invalidateQueries({
      queryKey: dashboardKeys.visitorStats(days)
    });
  } else {
    queryClient.invalidateQueries({
      queryKey: [...dashboardKeys.all, 'visitor-stats']
    });
  }
}

export function invalidateCashFlow(
  queryClient: QueryClient,
  period?: 'weekly' | 'monthly'
): void {
  if (period !== undefined) {
    queryClient.invalidateQueries({ queryKey: dashboardKeys.cashFlow(period) });
  } else {
    queryClient.invalidateQueries({
      queryKey: [...dashboardKeys.all, 'cash-flow']
    });
  }
}

export function invalidateAllDashboard(queryClient: QueryClient): void {
  queryClient.invalidateQueries({ queryKey: dashboardKeys.all });
}

export function invalidateSalesStats(queryClient: QueryClient): void {
  queryClient.invalidateQueries({ queryKey: dashboardKeys.salesStats() });
}

export interface InvalidateSalesRelatedStatsOptions {
  invalidateCashFlow?: boolean;
}

function toLocalDateOnlyString(date: Date): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');

  return `${year}-${month}-${day}`;
}

function updateCashFlowWithIncome(
  cashFlow: CashFlowResponse | undefined,
  paymentDateStr: string,
  incomeDelta: number
): CashFlowResponse | undefined {
  if (!cashFlow || incomeDelta === 0 || cashFlow.data.length === 0) {
    return cashFlow;
  }

  const periodIndex = cashFlow.data.findIndex(
    (item) =>
      item.periodStart <= paymentDateStr && paymentDateStr <= item.periodEnd
  );

  const patchIndex =
    periodIndex >= 0 ? periodIndex : cashFlow.data.length - 1;
  const existing = cashFlow.data[patchIndex];
  if (!existing) {
    return cashFlow;
  }

  const updatedData = [...cashFlow.data];
  const currentAmount = parseNumeric(existing.amount);
  updatedData[patchIndex] = {
    ...existing,
    amount: (currentAmount + incomeDelta).toFixed(2)
  };

  const currentTotal = parseNumeric(String(cashFlow.total));

  return {
    ...cashFlow,
    data: updatedData,
    total: (currentTotal + incomeDelta).toFixed(2)
  };
}

export interface CashFlowIncomeDeltaEntry {
  receivedAtIso?: string;
  incomeDelta: number;
}

function applyCashFlowIncomeEntries(
  cashFlow: CashFlowResponse | undefined,
  entries: CashFlowIncomeDeltaEntry[]
): CashFlowResponse | undefined {
  return entries.reduce((current, entry) => {
    if (entry.incomeDelta === 0) {
      return current;
    }

    const paymentDate = entry.receivedAtIso
      ? new Date(entry.receivedAtIso)
      : new Date();
    const paymentDateStr = Number.isNaN(paymentDate.getTime())
      ? toLocalDateOnlyString(new Date())
      : toLocalDateOnlyString(paymentDate);

    return updateCashFlowWithIncome(
      current,
      paymentDateStr,
      entry.incomeDelta
    );
  }, cashFlow);
}

export async function optimisticallyAdjustCashFlowIncome(
  queryClient: QueryClient,
  receivedAtIso: string | undefined,
  incomeDelta: number
): Promise<{
  previousWeekly: CashFlowResponse | undefined;
  previousMonthly: CashFlowResponse | undefined;
}> {
  await queryClient.cancelQueries({
    queryKey: [...dashboardKeys.all, 'cash-flow']
  });

  const previousWeekly = queryClient.getQueryData<CashFlowResponse>(
    dashboardKeys.cashFlow('weekly')
  );
  const previousMonthly = queryClient.getQueryData<CashFlowResponse>(
    dashboardKeys.cashFlow('monthly')
  );

  const paymentDate = receivedAtIso
    ? new Date(receivedAtIso)
    : new Date();
  const paymentDateStr = Number.isNaN(paymentDate.getTime())
    ? toLocalDateOnlyString(new Date())
    : toLocalDateOnlyString(paymentDate);

  queryClient.setQueryData<CashFlowResponse>(
    dashboardKeys.cashFlow('weekly'),
    (old) => updateCashFlowWithIncome(old, paymentDateStr, incomeDelta)
  );
  queryClient.setQueryData<CashFlowResponse>(
    dashboardKeys.cashFlow('monthly'),
    (old) => updateCashFlowWithIncome(old, paymentDateStr, incomeDelta)
  );

  return { previousWeekly, previousMonthly };
}

export async function optimisticallyAdjustCashFlowIncomeEntries(
  queryClient: QueryClient,
  entries: CashFlowIncomeDeltaEntry[]
): Promise<{
  previousWeekly: CashFlowResponse | undefined;
  previousMonthly: CashFlowResponse | undefined;
}> {
  await queryClient.cancelQueries({
    queryKey: [...dashboardKeys.all, 'cash-flow']
  });

  const previousWeekly = queryClient.getQueryData<CashFlowResponse>(
    dashboardKeys.cashFlow('weekly')
  );
  const previousMonthly = queryClient.getQueryData<CashFlowResponse>(
    dashboardKeys.cashFlow('monthly')
  );

  queryClient.setQueryData<CashFlowResponse>(
    dashboardKeys.cashFlow('weekly'),
    (old) => applyCashFlowIncomeEntries(old, entries)
  );
  queryClient.setQueryData<CashFlowResponse>(
    dashboardKeys.cashFlow('monthly'),
    (old) => applyCashFlowIncomeEntries(old, entries)
  );

  return { previousWeekly, previousMonthly };
}

export function restoreCashFlowIncome(
  queryClient: QueryClient,
  previousWeekly: CashFlowResponse | undefined,
  previousMonthly: CashFlowResponse | undefined
): void {
  if (previousWeekly !== undefined) {
    queryClient.setQueryData(
      dashboardKeys.cashFlow('weekly'),
      previousWeekly
    );
  }
  if (previousMonthly !== undefined) {
    queryClient.setQueryData(
      dashboardKeys.cashFlow('monthly'),
      previousMonthly
    );
  }
}

export function invalidateSalesRelatedStats(
  queryClient: QueryClient,
  options?: InvalidateSalesRelatedStatsOptions
): void {
  queryClient.invalidateQueries({ queryKey: dashboardKeys.init() });
  queryClient.invalidateQueries({ queryKey: dashboardKeys.stats() });
  queryClient.invalidateQueries({ queryKey: dashboardKeys.salesStats() });
  if (options?.invalidateCashFlow !== false) {
    queryClient.invalidateQueries({
      queryKey: [...dashboardKeys.all, 'cash-flow']
    });
  }
}

export function invalidateVisitRelatedStats(queryClient: QueryClient): void {
  queryClient.invalidateQueries({ queryKey: dashboardKeys.init() });
  queryClient.invalidateQueries({ queryKey: dashboardKeys.stats() });
  queryClient.invalidateQueries({
    queryKey: dashboardKeys.popularTreatments()
  });
  queryClient.invalidateQueries({
    queryKey: [...dashboardKeys.all, 'visitor-stats']
  });
}

export function seedDashboardCaches(
  queryClient: QueryClient,
  data: DashboardInitResponse
): void {
  queryClient.setQueryData(dashboardKeys.stats(), data.stats);
  queryClient.setQueryData(dashboardKeys.cashFlow('weekly'), data.cashFlow);
  queryClient.setQueryData(
    dashboardKeys.popularTreatments(),
    data.popularTreatments
  );
}

export function invalidateDashboardInit(queryClient: QueryClient): void {
  queryClient.invalidateQueries({ queryKey: dashboardKeys.init() });
}

export function invalidateDentistPatients(
  queryClient: QueryClient,
  dentistId?: string
): void {
  if (dentistId) {
    queryClient.invalidateQueries({
      queryKey: dashboardKeys.dentistPatients(dentistId)
    });
  } else {
    queryClient.invalidateQueries({
      queryKey: [...dashboardKeys.all, 'dentist-patients']
    });
  }
}

export function optimisticallyAdjustDentistPatientCount(
  queryClient: QueryClient,
  dentistId: string,
  adjustment: number
): number | undefined {
  const key = dashboardKeys.dentistPatients(dentistId);
  const previous = queryClient.getQueryData<number>(key);
  if (previous !== undefined) {
    queryClient.setQueryData(key, Math.max(0, previous + adjustment));
  }

  return previous;
}

export function restoreDentistPatientCount(
  queryClient: QueryClient,
  dentistId: string,
  previousCount: number | undefined
): void {
  if (previousCount !== undefined) {
    queryClient.setQueryData(
      dashboardKeys.dentistPatients(dentistId),
      previousCount
    );
  }
}

/**
 * Uses dentistShareAmount (not full payment) for totalSales because the
 * dashboard and sales stats are scoped to the logged-in dentist's share.
 * fullPaymentAmount is only used for totalUnpaid deduction when provided.
 */
export async function optimisticallyAdjustSalesStats(
  queryClient: QueryClient,
  dentistShareAmount: number,
  fullPaymentAmount?: number
): Promise<SalesStatsResponse | undefined> {
  await queryClient.cancelQueries({ queryKey: dashboardKeys.salesStats() });

  const previous = queryClient.getQueryData<SalesStatsResponse>(
    dashboardKeys.salesStats()
  );

  if (previous) {
    const currentSales = parseNumeric(previous.totalSales);
    const currentUnpaid = parseNumeric(previous.totalUnpaid);
    const unpaidDeduction = fullPaymentAmount ?? dentistShareAmount;
    const newUnpaid = Math.max(0, currentUnpaid - unpaidDeduction);

    queryClient.setQueryData<SalesStatsResponse>(dashboardKeys.salesStats(), {
      ...previous,
      totalSales: (currentSales + dentistShareAmount).toFixed(2),
      totalPayments: previous.totalPayments + 1,
      totalUnpaid: newUnpaid.toFixed(2)
    });
  }

  return previous;
}

export function restoreSalesStats(
  queryClient: QueryClient,
  previous: SalesStatsResponse | undefined
): void {
  if (previous !== undefined) {
    queryClient.setQueryData(dashboardKeys.salesStats(), previous);
  }
}

export async function optimisticallyReduceSalesStats(
  queryClient: QueryClient,
  salesReduction: number,
  unpaidReduction: number,
  paymentsCountReduction: number = 0
): Promise<SalesStatsResponse | undefined> {
  await queryClient.cancelQueries({ queryKey: dashboardKeys.salesStats() });

  const previous = queryClient.getQueryData<SalesStatsResponse>(
    dashboardKeys.salesStats()
  );

  if (previous) {
    const currentSales = parseNumeric(previous.totalSales);
    const currentUnpaid = parseNumeric(previous.totalUnpaid);

    queryClient.setQueryData<SalesStatsResponse>(dashboardKeys.salesStats(), {
      ...previous,
      totalSales: Math.max(0, currentSales - salesReduction).toFixed(2),
      totalPayments: Math.max(
        0,
        previous.totalPayments - paymentsCountReduction
      ),
      totalUnpaid: Math.max(0, currentUnpaid - unpaidReduction).toFixed(2)
    });
  }

  return previous;
}

export async function optimisticallyAdjustSalesStatsUnpaid(
  queryClient: QueryClient,
  delta: number
): Promise<SalesStatsResponse | undefined> {
  await queryClient.cancelQueries({ queryKey: dashboardKeys.salesStats() });

  const previous = queryClient.getQueryData<SalesStatsResponse>(
    dashboardKeys.salesStats()
  );

  if (previous) {
    const currentUnpaid = parseNumeric(previous.totalUnpaid);

    queryClient.setQueryData<SalesStatsResponse>(dashboardKeys.salesStats(), {
      ...previous,
      totalUnpaid: Math.max(0, currentUnpaid + delta).toFixed(2)
    });
  }

  return previous;
}

export async function optimisticallyAdjustDashboardStats(
  queryClient: QueryClient,
  dentistShareAmount: number,
  fullPaymentAmount?: number
): Promise<DashboardStatsResponse | undefined> {
  await queryClient.cancelQueries({ queryKey: dashboardKeys.stats() });

  const previous = queryClient.getQueryData<DashboardStatsResponse>(
    dashboardKeys.stats()
  );

  if (previous) {
    const currentRevenue = parseNumeric(previous.revenue.total);
    const currentOutstanding = parseNumeric(previous.outstandingInvoices.total);
    const outstandingDeduction = fullPaymentAmount ?? dentistShareAmount;

    queryClient.setQueryData<DashboardStatsResponse>(dashboardKeys.stats(), {
      ...previous,
      revenue: {
        ...previous.revenue,
        total: (currentRevenue + dentistShareAmount).toFixed(2),
        paymentsCount: previous.revenue.paymentsCount + 1
      },
      outstandingInvoices: {
        ...previous.outstandingInvoices,
        total: Math.max(0, currentOutstanding - outstandingDeduction).toFixed(2)
      }
    });
  }

  return previous;
}

export function restoreDashboardStats(
  queryClient: QueryClient,
  previous: DashboardStatsResponse | undefined
): void {
  if (previous !== undefined) {
    queryClient.setQueryData(dashboardKeys.stats(), previous);
  }
}

export async function optimisticallyReduceOutstandingInvoice(
  queryClient: QueryClient,
  outstandingAmount: number,
  invoiceCount: number = 1
): Promise<DashboardStatsResponse | undefined> {
  await queryClient.cancelQueries({ queryKey: dashboardKeys.stats() });

  const previous = queryClient.getQueryData<DashboardStatsResponse>(
    dashboardKeys.stats()
  );

  if (previous) {
    const currentOutstanding = parseNumeric(previous.outstandingInvoices.total);
    const currentCount = previous.outstandingInvoices.count;

    queryClient.setQueryData<DashboardStatsResponse>(dashboardKeys.stats(), {
      ...previous,
      outstandingInvoices: {
        ...previous.outstandingInvoices,
        total: Math.max(0, currentOutstanding - outstandingAmount).toFixed(2),
        count: Math.max(0, currentCount - invoiceCount)
      }
    });
  }

  return previous;
}

export async function optimisticallyAdjustOutstandingAmount(
  queryClient: QueryClient,
  delta: number
): Promise<DashboardStatsResponse | undefined> {
  await queryClient.cancelQueries({ queryKey: dashboardKeys.stats() });

  const previous = queryClient.getQueryData<DashboardStatsResponse>(
    dashboardKeys.stats()
  );

  if (previous) {
    const currentOutstanding = parseNumeric(previous.outstandingInvoices.total);

    queryClient.setQueryData<DashboardStatsResponse>(dashboardKeys.stats(), {
      ...previous,
      outstandingInvoices: {
        ...previous.outstandingInvoices,
        total: Math.max(0, currentOutstanding + delta).toFixed(2)
      }
    });
  }

  return previous;
}

export async function optimisticallyReduceRevenueAndOutstanding(
  queryClient: QueryClient,
  revenueReduction: number,
  outstandingReduction: number,
  paymentsCountReduction: number = 0,
  invoiceCountReduction: number = 0
): Promise<DashboardStatsResponse | undefined> {
  await queryClient.cancelQueries({ queryKey: dashboardKeys.stats() });

  const previous = queryClient.getQueryData<DashboardStatsResponse>(
    dashboardKeys.stats()
  );

  if (previous) {
    const currentRevenue = parseNumeric(previous.revenue.total);
    const currentOutstanding = parseNumeric(previous.outstandingInvoices.total);

    queryClient.setQueryData<DashboardStatsResponse>(dashboardKeys.stats(), {
      ...previous,
      revenue: {
        ...previous.revenue,
        total: Math.max(0, currentRevenue - revenueReduction).toFixed(2),
        paymentsCount: Math.max(
          0,
          previous.revenue.paymentsCount - paymentsCountReduction
        )
      },
      outstandingInvoices: {
        ...previous.outstandingInvoices,
        total: Math.max(0, currentOutstanding - outstandingReduction).toFixed(
          2
        ),
        count: Math.max(
          0,
          previous.outstandingInvoices.count - invoiceCountReduction
        )
      }
    });
  }

  return previous;
}

export interface CommissionChangeOptimisticContext {
  previousDashboardStats?: DashboardStatsResponse;
  previousSalesStats?: SalesStatsResponse;
}

export async function optimisticallyRecalculateOutstandingForCommissionChange(
  queryClient: QueryClient,
  oldCommissionRate: number,
  newCommissionRate: number
): Promise<CommissionChangeOptimisticContext> {
  const context: CommissionChangeOptimisticContext = {};

  if (oldCommissionRate === newCommissionRate || oldCommissionRate === 0) {
    return context;
  }

  await queryClient.cancelQueries({ queryKey: dashboardKeys.stats() });
  await queryClient.cancelQueries({ queryKey: dashboardKeys.salesStats() });

  const previousDashboardStats =
    queryClient.getQueryData<DashboardStatsResponse>(dashboardKeys.stats());
  const previousSalesStats = queryClient.getQueryData<SalesStatsResponse>(
    dashboardKeys.salesStats()
  );

  context.previousDashboardStats = previousDashboardStats;
  context.previousSalesStats = previousSalesStats;

  const ratio = newCommissionRate / oldCommissionRate;

  if (previousDashboardStats) {
    const currentOutstanding = parseNumeric(
      previousDashboardStats.outstandingInvoices.total
    );
    const newOutstanding = Math.round(currentOutstanding * ratio * 100) / 100;

    queryClient.setQueryData<DashboardStatsResponse>(dashboardKeys.stats(), {
      ...previousDashboardStats,
      outstandingInvoices: {
        ...previousDashboardStats.outstandingInvoices,
        total: Math.max(0, newOutstanding).toFixed(2)
      }
    });
  }

  if (previousSalesStats) {
    const currentUnpaid = parseNumeric(previousSalesStats.totalUnpaid);
    const newUnpaid = Math.round(currentUnpaid * ratio * 100) / 100;

    queryClient.setQueryData<SalesStatsResponse>(dashboardKeys.salesStats(), {
      ...previousSalesStats,
      totalUnpaid: Math.max(0, newUnpaid).toFixed(2)
    });
  }

  return context;
}

export function restoreCommissionChangeOptimisticContext(
  queryClient: QueryClient,
  context: CommissionChangeOptimisticContext | undefined
): void {
  if (!context) return;

  if (context.previousDashboardStats) {
    queryClient.setQueryData(
      dashboardKeys.stats(),
      context.previousDashboardStats
    );
  }

  if (context.previousSalesStats) {
    queryClient.setQueryData(
      dashboardKeys.salesStats(),
      context.previousSalesStats
    );
  }
}
