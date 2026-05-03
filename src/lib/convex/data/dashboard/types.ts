import type { UnbrandConvexIds } from '@/lib/convex/ids';
import type { api } from '@convex-be/_generated/api';
import type { FunctionArgs, FunctionReturnType } from 'convex/server';

export type DashboardKpiStatsResponse = FunctionReturnType<
  typeof api.dashboard.getKpiStats
>;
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

export type DashboardPopularTreatmentsResponse = FunctionReturnType<
  typeof api.dashboard.getPopularTreatments
>;
export type PopularTreatmentsResponse = DashboardPopularTreatmentsResponse;
export type PopularTreatmentItem = PopularTreatmentsResponse['data'][number];

export type DashboardCashFlowResponse = FunctionReturnType<
  typeof api.dashboard.getCashFlow
>;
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

export type DashboardStockOverviewResponse = FunctionReturnType<
  typeof api.dashboard.getStockOverviewForActiveClinic
>;
export type DashboardStockOverviewCounts =
  DashboardStockOverviewResponse['counts'];
export type DashboardStockOverviewCriticalItem =
  DashboardStockOverviewResponse['criticalItems'][number];
export type DashboardStockOverviewBranch =
  DashboardStockOverviewResponse['branches'][number];
export type DashboardStockStatus = DashboardStockOverviewCriticalItem['status'];

export type DashboardTodayVisitsResponse = FunctionReturnType<
  typeof api.dashboard.getTodayVisits
>;
export type DashboardTodayVisit = DashboardTodayVisitsResponse[number];

export type DashboardPatientListResponse = FunctionReturnType<
  typeof api.dashboard.listPatients
>;
export type DashboardPatientRow = DashboardPatientListResponse['page'][number];

export type GetDashboardCashFlowQueryParams = UnbrandConvexIds<
  FunctionArgs<typeof api.dashboard.getCashFlow>
>;
export type GetDashboardStockOverviewQueryParams = UnbrandConvexIds<
  FunctionArgs<typeof api.dashboard.getStockOverviewForActiveClinic>
>;
export type CashFlowPeriod = NonNullable<
  GetDashboardCashFlowQueryParams['period']
>;
export type GetDashboardTodayVisitsQueryParams = UnbrandConvexIds<
  FunctionArgs<typeof api.dashboard.getTodayVisits>
>;
export type GetDashboardPatientsQueryParams = UnbrandConvexIds<
  FunctionArgs<typeof api.dashboard.listPatients>
>;
export type DashboardPatientSortBy = NonNullable<
  GetDashboardPatientsQueryParams['sortBy']
>;

export interface DashboardQueryOptions {
  enabled?: boolean;
}
