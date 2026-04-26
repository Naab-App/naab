import type {
  CashFlowResponse,
  ConvexDashboardCashFlow,
  ConvexDashboardKpiStats,
  ConvexDashboardPopularTreatments,
  ConvexDashboardSalesStats,
  ConvexDashboardStockOverview,
  DashboardStatsResponse,
  DashboardStockOverviewResponse,
  PopularTreatmentsResponse,
  SalesStatsResponse
} from '@/lib/convex/api';

const CASH_FLOW_REFERENCE_INTERVAL_MS = 60 * 60 * 1000;

/**
 * Stable reference instant for Convex `getCashFlow` (hourly boundary). Matches
 * backend expectation so the query stays cacheable and deterministic.
 */
export function getCashFlowReferenceTimestampMs(
  nowMs: number = Date.now()
): number {
  return (
    Math.floor(nowMs / CASH_FLOW_REFERENCE_INTERVAL_MS) *
    CASH_FLOW_REFERENCE_INTERVAL_MS
  );
}

export function mapConvexCashFlowToResponse(
  raw: ConvexDashboardCashFlow
): CashFlowResponse {
  return {
    data: raw.data.map((bucket) => ({
      periodStart: bucket.periodStart,
      periodEnd: bucket.periodEnd,
      label: bucket.label,
      amount: bucket.amount.toFixed(2),
      expense: bucket.expense.toFixed(2)
    })),
    total: raw.total.toFixed(2),
    totalExpense: raw.totalExpense.toFixed(2)
  };
}

export function mapConvexKpiToDashboardStats(
  raw: ConvexDashboardKpiStats
): DashboardStatsResponse {
  return {
    revenue: {
      total: raw.revenue.total.toFixed(2),
      paymentsCount: raw.revenue.paymentsCount
    },
    outstandingInvoices: {
      total: raw.outstandingInvoices.total.toFixed(2),
      count: raw.outstandingInvoices.count
    },
    myPatients: { count: raw.myPatients.count }
  };
}

export function mapConvexStockOverviewToResponse(
  raw: ConvexDashboardStockOverview
): DashboardStockOverviewResponse {
  return raw;
}

export function mapConvexPopularTreatmentsToResponse(
  raw: ConvexDashboardPopularTreatments
): PopularTreatmentsResponse {
  return raw;
}

export function mapConvexSalesStatsToResponse(
  raw: ConvexDashboardSalesStats
): SalesStatsResponse {
  return {
    totalSales: raw.totalSales.toFixed(2),
    totalPayments: raw.totalPayments,
    totalUnpaid: raw.totalUnpaid.toFixed(2),
    period: raw.period
  };
}
