import type {
  CashFlowResponse,
  DashboardCashFlowResponse,
  DashboardKpiStatsResponse,
  DashboardPopularTreatmentsResponse,
  DashboardStatsResponse,
  DashboardStockOverviewResponse,
  PopularTreatmentsResponse
} from '@/lib/convex/data/dashboard/types';

const CASH_FLOW_REFERENCE_INTERVAL_MS = 60 * 60 * 1000;

export function getCashFlowReferenceTimestampMs(
  nowMs: number = Date.now()
): number {
  return (
    Math.floor(nowMs / CASH_FLOW_REFERENCE_INTERVAL_MS) *
    CASH_FLOW_REFERENCE_INTERVAL_MS
  );
}

export function mapConvexCashFlowToResponse(
  raw: DashboardCashFlowResponse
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
  raw: DashboardKpiStatsResponse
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
  raw: DashboardStockOverviewResponse
): DashboardStockOverviewResponse {
  return raw;
}

export function mapConvexPopularTreatmentsToResponse(
  raw: DashboardPopularTreatmentsResponse
): PopularTreatmentsResponse {
  return raw;
}
