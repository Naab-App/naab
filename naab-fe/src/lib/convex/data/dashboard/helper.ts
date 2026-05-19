import type {
  CashFlowResponse,
  DashboardCashFlowResponse,
  DashboardKpiStatsResponse,
  DashboardPopularTreatmentsResponse,
  DashboardStatsResponse,
  DashboardStockOverviewResponse,
  PopularTreatmentsResponse
} from '@/lib/convex/data/dashboard/types';
import { floorTimestampToIntervalMs } from '@/utils/common/floor-timestamp-to-interval';

export function getCashFlowReferenceTimestampMs(
  nowMs: number = Date.now()
): number {
  return floorTimestampToIntervalMs(nowMs);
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
