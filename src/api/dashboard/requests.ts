import type {
  ConvexDashboardCashFlow,
  ConvexDashboardKpiStats,
  ConvexDashboardPopularTreatments,
  ConvexDashboardSalesStats,
  ConvexDashboardStockOverview
} from '@/lib/convex/api';
import { api as convexApi } from '@/lib/convex/api';
import { convexClient } from '@/lib/convex/client';
import { apiClient } from '../openapi-instance';
import type {
  CashFlowResponse,
  DashboardInitResponse,
  DashboardStatsResponse,
  DashboardStockOverviewResponse,
  PopularTreatmentsResponse,
  SalesStatsResponse
} from './types';

function requireConvexClient() {
  if (!convexClient) {
    throw new Error('Convex client is not configured');
  }

  return convexClient;
}

const CASH_FLOW_REFERENCE_INTERVAL_MS = 60 * 60 * 1000;

/**
 * Stable reference instant for Convex `getCashFlow` (hourly boundary). Matches
 * backend expectation so the query stays cacheable and deterministic.
 */
export function getCashFlowReferenceTimestampMs(nowMs: number = Date.now()): number {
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

async function getDashboardStatsFn(): Promise<DashboardStatsResponse> {
  const raw = await requireConvexClient().query(
    convexApi.dashboard.getKpiStats,
    {}
  );

  return mapConvexKpiToDashboardStats(raw);
}

async function getPopularTreatmentsFn(): Promise<PopularTreatmentsResponse> {
  const raw = await requireConvexClient().query(
    convexApi.dashboard.getPopularTreatments,
    {}
  );

  return mapConvexPopularTreatmentsToResponse(raw);
}

async function getVisitorStatsFn(days: number = 90) {
  const response = await apiClient.GET('/api/v1/dashboard/visitor-stats', {
    params: { query: { days } }
  });

  if (response.data === undefined) {
    throw new Error('No data returned from get visitor stats');
  }

  return response.data;
}

async function getCashFlowFn(
  period: 'weekly' | 'monthly' = 'weekly',
  referenceTimestamp: number = getCashFlowReferenceTimestampMs()
): Promise<CashFlowResponse> {
  const raw = await requireConvexClient().query(
    convexApi.dashboard.getCashFlow,
    { period, referenceTimestamp }
  );

  return mapConvexCashFlowToResponse(raw);
}

async function getSalesStatsFn(
  referenceTimestamp: number,
  timezoneOffsetMinutes: number
): Promise<SalesStatsResponse> {
  const raw = await requireConvexClient().query(
    convexApi.dashboard.getSalesStats,
    { referenceTimestamp, timezoneOffsetMinutes }
  );

  return mapConvexSalesStatsToResponse(raw);
}

async function getStockOverviewFn(): Promise<DashboardStockOverviewResponse> {
  const raw = await requireConvexClient().query(
    convexApi.dashboard.getStockOverviewForActiveClinic,
    {}
  );

  return mapConvexStockOverviewToResponse(raw);
}

async function getDashboardInitFn(): Promise<DashboardInitResponse> {
  const response = await apiClient.GET('/api/v1/dashboard/init');

  if (response.data === undefined) {
    throw new Error('No data returned from get dashboard init data');
  }

  return response.data as unknown as DashboardInitResponse;
}

export const functions = {
  getDashboardStats: getDashboardStatsFn,
  getPopularTreatments: getPopularTreatmentsFn,
  getVisitorStats: getVisitorStatsFn,
  getCashFlow: getCashFlowFn,
  getSalesStats: getSalesStatsFn,
  getStockOverview: getStockOverviewFn,
  getDashboardInit: getDashboardInitFn
};

export {
  getDashboardStatsFn,
  getPopularTreatmentsFn,
  getVisitorStatsFn,
  getCashFlowFn,
  getSalesStatsFn,
  getStockOverviewFn,
  getDashboardInitFn
};
