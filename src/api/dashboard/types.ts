import type { UseQueryOptions } from '@tanstack/react-query';

import type { paths } from '@/@types/generated/api';

export type DashboardStatsResponse =
  paths['/api/v1/dashboard/stats']['get']['responses']['200']['content']['application/json'];

export type PopularTreatmentsResponse =
  paths['/api/v1/dashboard/popular-treatments']['get']['responses']['200']['content']['application/json'];

export type PopularTreatmentItem = PopularTreatmentsResponse['data'][number];

export type VisitorStatsResponse =
  paths['/api/v1/dashboard/visitor-stats']['get']['responses']['200']['content']['application/json'];

export type DailyVisitorStat = VisitorStatsResponse['data'][number];

export type CashFlowResponse =
  paths['/api/v1/dashboard/cash-flow']['get']['responses']['200']['content']['application/json'];

export type CashFlowDataPoint = CashFlowResponse['data'][number];

export type CashFlowPeriod = 'weekly' | 'monthly';

export type SalesStatsResponse =
  paths['/api/v1/dashboard/sales-stats']['get']['responses']['200']['content']['application/json'];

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
  assetValue: number;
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

export type DashboardQueryOptions<TData> = Omit<
  UseQueryOptions<TData, unknown>,
  'queryFn' | 'queryKey'
>;
