import type { LegacyDataHookOptions } from './legacy-query-options';

/**
 * Normalized KPI stats for the dentist dashboard (TanStack cache + optimistic
 * updates). Monetary fields stay as decimal strings for compatibility with
 * existing dashboard cache-utils.
 */
export interface DashboardStatsResponse {
  revenue: {
    total: string;
    paymentsCount: number;
  };
  outstandingInvoices: {
    total: string;
    count: number;
  };
  myPatients: {
    count: number;
  };
}

export interface PopularTreatmentsResponse {
  data: Array<{ title: string; count: number }>;
}

export type PopularTreatmentItem = PopularTreatmentsResponse['data'][number];

export interface VisitorStatsResponse {
  data: Array<{
    date: string;
    visitors: number;
    returning: number;
  }>;
}

export type DailyVisitorStat = VisitorStatsResponse['data'][number];

/** Cash-flow chart payload (decimal strings for chart + legacy cache-utils). */
export interface CashFlowResponse {
  data: Array<{
    periodStart: string;
    periodEnd: string;
    label: string;
    amount: string;
    expense: string;
  }>;
  total: string;
  totalExpense: string;
}

export type CashFlowDataPoint = CashFlowResponse['data'][number];

export type CashFlowPeriod = 'weekly' | 'monthly';

export interface SalesStatsResponse {
  totalSales: string;
  totalPayments: number;
  totalUnpaid: string;
  period: { start: string; end: string };
}

export type SalesStatItem = SalesStatsResponse;

export interface DashboardStockOverviewCounts {
  total: number;
  available: number;
  lowStock: number;
  outOfStock: number;
}

export type DashboardStockStatus = 'low_stock' | 'out_of_stock';

export interface DashboardStockOverviewCriticalItem {
  stockItemId: string;
  stockItemName: string;
  branchId: string;
  branchName: string;
  quantity: number;
  assetValue: string;
  status: DashboardStockStatus;
}

export interface DashboardStockOverviewBranch {
  id: string;
  name: string;
  code: string;
  address: string | null;
}

export interface DashboardStockOverviewResponse {
  counts: DashboardStockOverviewCounts;
  criticalItems: DashboardStockOverviewCriticalItem[];
  branches: DashboardStockOverviewBranch[];
}

export interface DashboardInitResponse {
  stats: DashboardStatsResponse;
  cashFlow: CashFlowResponse;
  popularTreatments: PopularTreatmentsResponse;
}

export type DashboardQueryOptions<TData> = LegacyDataHookOptions<TData>;
